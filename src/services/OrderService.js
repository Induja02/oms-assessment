class OrderService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
    }

    async createOrder(headers, items) {
        try {
            const response = await this.request.post(`${this.baseURL}/api/orders`, {
                headers,
                data: { items }
            });
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`Create order failed: ${error.message}`);
        }
    }

    async getOrder(headers, orderId) {
        try {
            const response = await this.request.get(`${this.baseURL}/api/orders/${orderId}`, {
                headers
            });
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`Get order ${orderId} failed: ${error.message}`);
        }
    }

    async listOrders(headers) {
        try {
            const response = await this.request.get(`${this.baseURL}/api/orders`, {
                headers
            });
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`List orders failed: ${error.message}`);
        }
    }
}

module.exports = { OrderService };
