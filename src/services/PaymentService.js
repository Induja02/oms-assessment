/**
 * PaymentService - Handles payment processing API interactions
 */
class PaymentService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
    }

    /**
     * Process payment for an order
     * @param {Object} headers - Auth headers
     * @param {string} orderId - Order ID to pay for
     * @param {string} paymentMethod - e.g. 'credit_card', 'debit_card'
     * @param {string} cardNumber - Card number (determines success/failure in mock)
     */
    async processPayment(headers, orderId, paymentMethod, cardNumber) {
        const response = await this.request.post(`${this.baseURL}/api/payments`, {
            headers,
            data: { orderId, paymentMethod, cardNumber }
        });
        const body = await response.json();
        return { response, body };
    }
}

module.exports = { PaymentService };
