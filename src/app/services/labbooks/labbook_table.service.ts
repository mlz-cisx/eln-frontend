import {HttpClient, HttpParams} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {environment} from '@environments/environment';
import {LabbookchildelementTableView} from "@joeseln/types";
import {map} from 'rxjs/operators';
import {Observable} from "rxjs";


@Injectable({
  providedIn: 'root'
})
export class LabbookTableService {

  public readonly apiUrl = `${environment.apiUrl}/labbooks/`;


  constructor(private readonly httpClient: HttpClient) {
  }

  public getList(labbook_id: string, params = new HttpParams()): Observable<{ total: number; data: LabbookchildelementTableView[] }> {
    return this.httpClient.get<LabbookchildelementTableView[]>(`${this.apiUrl}${labbook_id}/elements_table/`, {params}).pipe(
      map(data => ({
        total: data.length,
        data: data,
      }))
    );
  }


}
