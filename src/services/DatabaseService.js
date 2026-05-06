/**
 * DatabaseService - Simulates direct DB access for validation
 * In a real project, this would use a DB client (pg, mysql2, etc.)
 * Here we use the mock server's /api/db/* endpoints to simulate DB queries
 */
class DatabaseService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
    }

    /**
     * Get order record directly from DB
     */
    async getOrderFromDB(orderId) {
        const response = await this.request.get(`${this.baseURL}/api/db/orders/${orderId}`);
        const body = await response.json();
        return { response, body };
    }

    /**
     * Get payment records for an order directly from DB
     */
    async getPaymentsFromDB(orderId) {
        const response = await this.request.get(`${this.baseURL}/api/db/payments/${orderId}`);
        const body = await response.json();
        return { response, body };
    }

    /**
     * Get product record directly from DB (for stock validation)
     */
    async getProductFromDB(productId) {
        const response = await this.request.get(`${this.baseURL}/api/db/products/${productId}`);
        const body = await response.json();
        return { response, body };
    }

    /**
     * Validate order exists in DB and matches expected data
     */
    async validateOrderInDB(orderId, expectedData) {
        const { body } = await this.getOrderFromDB(orderId);
        const record = body.record;

        const validations = {
            exists: !!record,
            source: body.source === 'database',
            statusMatch: record?.status === expectedData.status,
            amountMatch: record?.totalAmount === expectedData.totalAmount,
            userMatch: record?.userId === expectedData.userId,
            itemCountMatch: record?.items?.length === expectedData.itemCount
        };

        return {
            record,
            validations,
            allPassed: Object.values(validations).every(v => v === true)
        };
    }

    /**
     * Validate payment exists in DB for given order
     */
    async validatePaymentInDB(orderId, expectedStatus) {
        const { body } = await this.getPaymentsFromDB(orderId);
        const records = body.records;

        const latestPayment = records[records.length - 1];

        const validations = {
            exists: records.length > 0,
            source: body.source === 'database',
            statusMatch: latestPayment?.status === expectedStatus,
            orderIdMatch: latestPayment?.orderId === orderId
        };

        return {
            records,
            latestPayment,
            validations,
            allPassed: Object.values(validations).every(v => v === true)
        };
    }

    /**
     * Validate stock was deducted after order
     */
    async validateStockDeduction(productId, expectedStock) {
        const { body } = await this.getProductFromDB(productId);
        const record = body.record;

        return {
            record,
            currentStock: record?.stock,
            expectedStock,
            stockCorrect: record?.stock === expectedStock
        };
    }
}

module.exports = { DatabaseService };
