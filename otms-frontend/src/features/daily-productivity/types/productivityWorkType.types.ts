export interface ProductivityWorkType {
    id: number;
    name: string;
    target: number;
    active: boolean;
    version: number;
}

export interface CreateProductivityWorkTypeRequest {
    name: string;
    target: number;
    active: boolean;
}

export interface UpdateProductivityWorkTypeRequest
    extends CreateProductivityWorkTypeRequest {
    version: number;
}