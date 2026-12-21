import { apiClient } from '@/api/client';
import { AUTH_URL } from '@/api/config';

export type PlaceType = 'HOME' | 'WORK' | 'OTHER';
export type PlaceInput = {
  type: PlaceType;
  nickname: string | null;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};
export type UserPlace = Omit<PlaceInput, 'type' | 'address' | 'latitude' | 'longitude'> & {
  id: number;
  type: PlaceType | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
};

type Response<T> = { statusCode: string; data: T; message: string };
const options = { baseUrl: AUTH_URL, auth: true };

export const getUserPlaces = async () =>
  (await apiClient<Response<UserPlace[]>>('/user-places', options)).data;

export const saveUserPlace = (input: PlaceInput, id?: number) =>
  apiClient<Response<UserPlace>>(id == null ? '/user-places' : `/user-places/${id}`, {
    ...options,
    method: id == null ? 'POST' : 'PUT',
    body: input,
  });

export const deleteUserPlace = (id: number) =>
  apiClient<Response<null>>(`/user-places/${id}`, { ...options, method: 'DELETE' });
