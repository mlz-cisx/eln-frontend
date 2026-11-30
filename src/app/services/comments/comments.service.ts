import {HttpClient, HttpParams} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {environment} from '@environments/environment';
import type {Comment, CommentPayload} from '@joeseln/types';
import type {Observable} from 'rxjs';
import {map} from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class CommentsService {
  public readonly apiUrl = `${environment.apiUrl}/comments/`;

  public constructor(private readonly httpClient: HttpClient) {
  }

  public add(comment: CommentPayload, params = new HttpParams()): Observable<Comment> {
    return this.httpClient.post<Comment>(this.apiUrl, comment, {params}).pipe(map(data => data));
  }

}
