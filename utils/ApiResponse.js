class ApiResponse {
  constructor(statusCode, data, message = "Success", error = null) {
    this.status = Boolean(statusCode < 400);
    this.data = data;
    this.message = message;
    if (!this.status || error) {
      this.error = error ?? "Request failed";
    }
  }
}

export { ApiResponse };
