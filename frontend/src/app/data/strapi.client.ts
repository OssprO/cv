import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { map, Observable } from 'rxjs';

/**
 * Where Strapi's REST API is served. The page and the API share an origin: in development
 * ng serve proxies /api to Strapi (proxy.conf.json), on the server nginx does.
 */
export const API_URL = new InjectionToken<string>('API_URL', { factory: () => '/api' });

export interface StrapiQuery {
  /** A list is sent indexed (populate[0]=a&populate[1]=b); a string, as it is (a.b). */
  populate?: readonly string[] | string;
  sort?: string;
}

/** Reads Strapi's REST API in one language and unwraps its `{ data }` envelope. */
@Injectable({ providedIn: 'root' })
export class StrapiClient {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  get<T>(path: string, locale: string, query: StrapiQuery = {}): Observable<T> {
    let params = new HttpParams().set('locale', locale);
    if (query.sort) {
      params = params.set('sort', query.sort);
    }
    if (typeof query.populate === 'string') {
      params = params.set('populate', query.populate);
    } else {
      query.populate?.forEach((relation, i) => {
        params = params.set(`populate[${i}]`, relation);
      });
    }
    return this.http
      .get<{ data: T }>(`${this.apiUrl}/${path}`, { params })
      .pipe(map((response) => response.data));
  }
}
