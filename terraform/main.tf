terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.24"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

# ── VPC ───────────────────────────────────────────────────────
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.1.2"

  name = "retailverse-vpc"
  cidr = "10.0.0.0/16"

  azs             = ["${var.aws_region}a", "${var.aws_region}b", "${var.aws_region}c"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]

  enable_nat_gateway     = true
  single_nat_gateway     = false          # HA: one NAT per AZ
  enable_dns_hostnames   = true
  enable_dns_support     = true

  tags = {
    Project     = "RetailVerse"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

# ── EKS Cluster ───────────────────────────────────────────────
module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "20.2.1"

  cluster_name    = "retailverse-eks"
  cluster_version = "1.29"

  vpc_id                         = module.vpc.vpc_id
  subnet_ids                     = module.vpc.private_subnets
  cluster_endpoint_public_access = true

  # Node Groups
  eks_managed_node_groups = {
    # General workloads node group
    general = {
      instance_types = ["t3.medium"]
      min_size       = 2
      max_size       = 10
      desired_size   = 3
      labels = {
        role = "general"
      }
    }

    # Payment service — dedicated node group (PCI compliance isolation)
    payment = {
      instance_types = ["t3.medium"]
      min_size       = 2
      max_size       = 6
      desired_size   = 2
      labels = {
        role = "payment"
      }
      taints = [{
        key    = "dedicated"
        value  = "payment"
        effect = "NO_SCHEDULE"
      }]
    }
  }

  tags = {
    Project     = "RetailVerse"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
}

# ── RDS PostgreSQL (for production persistence) ───────────────
resource "aws_db_subnet_group" "retailverse" {
  name       = "retailverse-db-subnet"
  subnet_ids = module.vpc.private_subnets

  tags = {
    Project = "RetailVerse"
  }
}

resource "aws_security_group" "rds" {
  name   = "retailverse-rds-sg"
  vpc_id = module.vpc.vpc_id

  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/16"]     # only from within VPC
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_instance" "retailverse" {
  identifier           = "retailverse-db"
  engine               = "postgres"
  engine_version       = "15.4"
  instance_class       = "db.t3.micro"
  allocated_storage    = 20
  max_allocated_storage = 100          # auto-scale storage

  db_name  = "retailverse"
  username = var.db_username
  password = var.db_password

  db_subnet_group_name   = aws_db_subnet_group.retailverse.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  backup_retention_period = 7          # 7-day backups (disaster recovery)
  backup_window           = "02:00-04:00"
  maintenance_window      = "Mon:04:00-Mon:06:00"

  multi_az               = true        # HA: failover to standby
  deletion_protection    = true
  skip_final_snapshot    = false
  final_snapshot_identifier = "retailverse-final-snapshot"

  tags = {
    Project     = "RetailVerse"
    Environment = var.environment
  }
}

# ── ElastiCache Redis (session cache) ─────────────────────────
resource "aws_elasticache_subnet_group" "retailverse" {
  name       = "retailverse-cache-subnet"
  subnet_ids = module.vpc.private_subnets
}

resource "aws_elasticache_replication_group" "retailverse" {
  replication_group_id = "retailverse-redis"
  description          = "RetailVerse session cache"
  node_type            = "cache.t3.micro"
  num_cache_clusters   = 2             # primary + replica
  automatic_failover_enabled = true

  subnet_group_name = aws_elasticache_subnet_group.retailverse.name

  at_rest_encryption_enabled = true
  transit_encryption_enabled = true

  tags = {
    Project = "RetailVerse"
  }
}

# ── S3 Bucket (Terraform state backend) ──────────────────────
resource "aws_s3_bucket" "terraform_state" {
  bucket = "retailverse-terraform-state-${var.environment}"

  tags = {
    Project = "RetailVerse"
    Purpose = "Terraform State"
  }
}

resource "aws_s3_bucket_versioning" "terraform_state" {
  bucket = aws_s3_bucket.terraform_state.id
  versioning_configuration {
    status = "Enabled"
  }
}
