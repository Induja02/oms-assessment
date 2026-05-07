class ProductService {
    constructor(request, baseURL) {
        this.request = request;
        this.baseURL = baseURL;
    }

    async getProducts(headers) {
        try {
            const response = await this.request.get(`${this.baseURL}/api/products`, {
                headers
            });
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`Get products failed: ${error.message}`);
        }
    }

    async getProduct(headers, productId) {
        try {
            const response = await this.request.get(`${this.baseURL}/api/products/${productId}`, {
                headers
            });
            const body = await response.json();
            return { response, body };
        } catch (error) {
            throw new Error(`Get product ${productId} failed: ${error.message}`);
        }
    }
}

module.exports = { ProductService };
