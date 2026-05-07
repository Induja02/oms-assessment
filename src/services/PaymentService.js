class PaymentService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
    }

    async processPayment(headers, orderId, paymentMethod, cardNumber) {
        try {
            const response = await this.request.post(`${this.baseURL}/api/payments`, {
                headers,
                data: { orderId, paymentMethod, cardNumber }
            });
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`Payment processing failed for order ${orderId}: ${error.message}`);
        }
    }
}

module.exports = { PaymentService };
