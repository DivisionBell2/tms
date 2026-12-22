export interface ChecklistDto {
    id: string;
    authroId: string;
    authorName: string;
    title: string;
    description: string;
    preconditions: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateChecklistRequestDto {
    authorId: string;
    authorName: string;
    title: string;
    description?: string;
    preconditions?: string;
}

export interface ListChecklistsRequestDto {
    page: number;
    pageSize: number;
    filter?: string;
}

export interface ListChecklistsResponseDto {
    items: ChecklistDto[];
    total: number;
    page: number;
    pageSize: number;
}