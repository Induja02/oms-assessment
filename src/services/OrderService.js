/**
 * OrderService - Handles order-related API interactions
 */
class OrderService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
    }

    /**
     * Create a new order
     * @param {Object} headers - Auth headers
     * @param {Array} items - Array of { productId, quantity }
     */
    async createOrder(headers, items) {
        const response = await this.request.post(`${this.baseURL}/api/orders`, {
            headers,
            data: { items }
        });
        const body = await response.json();
        return { response, body };
    }

    /**
     * Get order by ID
     */
    async getOrder(headers, orderId) {
        const response = await this.request.get(`${this.baseURL}/api/orders/${orderId}`, {
            headers
        });
        const body = await response.json();
        return { response, body };
    }

    /**
     * Get all orders for authenticated user
     */
    async listOrders(headers) {
        const response = await this.request.get(`${this.baseURL}/api/orders`, {
            headers
        });
        const body = await response.json();
        return { response, body };
    }
}

module.exports = { OrderService };
