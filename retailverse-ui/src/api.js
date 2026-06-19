import axios from 'axios'

export const userAPI  = axios.create({ baseURL: 'http://localhost:8001' })
export const productAPI = axios.create({ baseURL: 'http://localhost:8002' })
export const orderAPI = axios.create({ baseURL: 'http://localhost:8003' })
export const paymentAPI = axios.create({ baseURL: 'http://localhost:8004' })
