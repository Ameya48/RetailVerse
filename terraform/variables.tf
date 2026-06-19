variable "aws_region" {
  description = "AWS region to deploy RetailVerse"
  type        = string
  default     = "ap-south-1"       # Mumbai — closest for India deployments
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "production"
  validation {
    condition     = contains(["development", "staging", "production"], var.environment)
    error_message = "Environment must be development, staging, or production."
  }
}

variable "db_username" {
  description = "PostgreSQL master username"
  type        = string
  default     = "retailverse_admin"
  sensitive   = true
}

variable "db_password" {
  description = "PostgreSQL master password"
  type        = string
  sensitive   = true
}

variable "cluster_name" {
  description = "EKS cluster name"
  type        = string
  default     = "retailverse-eks"
}
