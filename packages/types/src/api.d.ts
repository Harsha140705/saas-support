export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
    errors?: ErrorDetail[];
    meta?: ResponseMeta;
}
export interface ErrorDetail {
    code: string;
    field?: string;
    message: string;
}
export interface ResponseMeta {
    requestId: string;
    processingMs: number;
}
export interface PaginatedResponse<T> {
    success: boolean;
    data: T[];
    pagination: PaginationMeta;
    message?: string;
}
export interface PaginationMeta {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}
export interface PaginationParams {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}
export interface SortConfig {
    field: string;
    direction: 'asc' | 'desc';
}
export interface WebSocketMessage<T = unknown> {
    event: string;
    tenantId: string;
    payload: T;
    timestamp: string;
}
export interface PresignedUrlResponse {
    uploadUrl: string;
    key: string;
    fileId: string;
    expiresAt: string;
}
export type ApiError = {
    status: number;
    data: {
        success: false;
        message: string;
        errors?: ErrorDetail[];
    };
};
//# sourceMappingURL=api.d.ts.map