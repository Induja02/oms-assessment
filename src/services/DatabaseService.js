// Simulates direct DB access for test validation.
// In a real project this would use pg/mysql2 — here we hit /api/db/* endpoints instead.
class DatabaseService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
    }

    async getOrderFromDB(orderId) {
        try {
            const response = await this.request.get(`${this.baseURL}/api/db/orders/${orderId}`);
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`DB lookup for order ${orderId} failed: ${error.message}`);
        }
    }

    async getPaymentsFromDB(orderId) {
        try {
            const response = await this.request.get(`${this.baseURL}/api/db/payments/${orderId}`);
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`DB lookup for payments on order ${orderId} failed: ${error.message}`);
        }
    }

    async getProductFromDB(productId) {
        try {
            const response = await this.request.get(`${this.baseURL}/api/db/products/${productId}`);
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`DB lookup for product ${productId} failed: ${error.message}`);
        }
    }

    async validateOrderInDB(orderId, expectedData) {
        const { body } = await this.getOrderFromDB(orderId);
        const record = body.record || null;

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

    async validatePaymentInDB(orderId, expectedStatus) {
        const { body } = await this.getPaymentsFromDB(orderId);
        const records = body.records || [];

        const latestPayment = records.length > 0 ? records[records.length - 1] : null;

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

    async validateStockDeduction(productId, expectedStock) {
        const { body } = await this.getProductFromDB(productId);
        const record = body.record || null;

        return {
            record,
            currentStock: record?.stock ?? null,
            expectedStock,
            stockCorrect: record?.stock === expectedStock
        };
    }
}

module.exports = { DatabaseService };
