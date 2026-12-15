import { apiClient } from "../../services/apiClient";

import type {
  OutpassType,
  CreateOutpassTypeRequest,
  UpdateOutpassTypeRequest,
  UpdateOutpassTypeStatusRequest,
} from "./outpass.types";

interface ApiResult<T> {
  data: T;
}

export interface OutpassTypePage {
  content: OutpassType[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

const BASE_URL = "/outpass/types";

export const outpassApi = {

  async getTypes(
    page = 0,
    size = 20,
    active?: boolean,
    signal?: AbortSignal,
  ): Promise<OutpassTypePage> {

    const response =
      await apiClient.get<ApiResult<OutpassTypePage>>(
        BASE_URL,
        {
          params: {
            page,
            size,
            active,
            sort: "id,asc",
          },
          signal,
        },
      );

    return response.data.data;
  },

  async getActiveTypes(
    signal?: AbortSignal,
  ): Promise<OutpassType[]> {

    const response =
      await apiClient.get<ApiResult<OutpassType[]>>(
        `${BASE_URL}/active`,
        { signal },
      );

    return response.data.data;
  },

  async getTypeById(
    id: number,
  ): Promise<OutpassType> {

    const response =
      await apiClient.get<ApiResult<OutpassType>>(
        `${BASE_URL}/${id}`,
      );

    return response.data.data;
  },

  async createType(
    request: CreateOutpassTypeRequest,
  ): Promise<OutpassType> {

    const response =
      await apiClient.post<ApiResult<OutpassType>>(
        BASE_URL,
        request,
      );

    return response.data.data;
  },

  async updateType(
    id: number,
    request: UpdateOutpassTypeRequest,
  ): Promise<OutpassType> {

    const response =
      await apiClient.put<ApiResult<OutpassType>>(
        `${BASE_URL}/${id}`,
        request,
      );

    return response.data.data;
  },

  async updateTypeStatus(
    id: number,
    request: UpdateOutpassTypeStatusRequest,
  ): Promise<OutpassType> {

    const response =
      await apiClient.patch<ApiResult<OutpassType>>(
        `${BASE_URL}/${id}/status`,
        request,
      );

    return response.data.data;
  },

  async getAllTypes(
  signal?: AbortSignal,
): Promise<OutpassType[]> {

  const pageSize = 100;

  const firstPage = await this.getTypes(
    0,
    pageSize,
    undefined,
    signal,
  );

  const types = [...firstPage.content];

  for (
    let page = 1;
    page < firstPage.totalPages;
    page++
  ) {
    const response = await this.getTypes(
      page,
      pageSize,
      undefined,
      signal,
    );

    types.push(...response.content);
  }

  return types;
},
};

