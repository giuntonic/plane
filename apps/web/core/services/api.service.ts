/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
import type { AxiosInstance, AxiosRequestConfig } from "axios";
import { create } from "axios";
// Pespo
import { isApprovalBlockedError, notifyApprovalBlocked } from "@/components/issues/piece-approval/helpers";

export abstract class APIService {
  protected baseURL: string;
  private axiosInstance: AxiosInstance;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.axiosInstance = create({
      baseURL,
      withCredentials: true,
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          const currentPath = window.location.pathname;
          // The entry page ("/") runs its own current-user request on mount;
          // when the session is expired that request 401s too, and redirecting
          // "/" to "/?next_path=/" reloads the page in an endless loop instead of
          // letting the sign-in screen render. Only bounce away from private
          // routes.
          // The query string goes along too: an invite link keeps its
          // invitation id and token there, and they have to survive sign-in.
          if (currentPath !== "/") {
            window.location.replace(
              `/${currentPath ? `?next_path=${encodeURIComponent(currentPath + window.location.search)}` : ``}`
            );
          }
        }
        // Pespo: peça com bloqueio aberto não vai para "Aprovada"; o aviso diz o que falta
        if (error.response?.status === 400 && isApprovalBlockedError(error.response.data)) {
          notifyApprovalBlocked(error.response.data);
        }
        return Promise.reject(error);
      }
    );
  }

  get(url: string, params = {}, config: AxiosRequestConfig = {}) {
    return this.axiosInstance.get(url, {
      ...params,
      ...config,
    });
  }

  post(url: string, data = {}, config: AxiosRequestConfig = {}) {
    return this.axiosInstance.post(url, data, config);
  }

  put(url: string, data = {}, config: AxiosRequestConfig = {}) {
    return this.axiosInstance.put(url, data, config);
  }

  patch(url: string, data = {}, config: AxiosRequestConfig = {}) {
    return this.axiosInstance.patch(url, data, config);
  }

  delete(url: string, data?: any, config: AxiosRequestConfig = {}) {
    return this.axiosInstance.delete(url, { data, ...config });
  }

  request(config = {}) {
    return this.axiosInstance(config);
  }
}
