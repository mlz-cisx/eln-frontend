import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {environment} from '@environments/environment';
import {firstValueFrom, Observable} from 'rxjs';
import {map} from 'rxjs/operators';
import type {TokenWithValidity, User, UserTokenInfo} from '@joeseln/types';
import {AuthService} from '@app/services';
import {Router} from "@angular/router";
import {UserState} from "@app/services/user/user.store";
import {UserQuery} from "@app/services/user/user.query";

@Injectable({
  providedIn: 'root'
})
export class UserService {

  constructor(private readonly httpClient: HttpClient,
              private _auth: AuthService,
              private router: Router,
              private readonly userQuery: UserQuery
  ) {

  }


  public login(payload: any): void {
    var data = new FormData()
    data.append('username', payload['username'].trim())
    data.append('password', payload['password'].trim())
    this.httpClient.post(`${environment.apiUrl}/token`, data).subscribe((res: any) => {
      if (res.access_token) {
        this._auth.setDataInLocalStorage('token', res.access_token)
        this.router.navigate(['/'])
      }
    })
  }

  public getUserMe(): Observable<User> {
    return this.httpClient.get<User>(`${environment.apiUrl}/users/me`)
  }

  public listUserTokens(): Observable<UserTokenInfo[]> {
    return this.httpClient.get<UserTokenInfo[]>(`${environment.apiUrl}/users/me/tokens`);
  }

  public createUserToken(name: string, validity_days: number): Observable<UserTokenInfo & {access_token: string}> {
    return this.httpClient.post<UserTokenInfo & {access_token: string}>(`${environment.apiUrl}/users/me/tokens`, {name, validity_days});
  }

  public revokeUserToken(id: string): Observable<void> {
    return this.httpClient.delete<void>(`${environment.apiUrl}/users/me/tokens/${encodeURIComponent(id)}`);
  }

  public getTransferToken(): Observable<TokenWithValidity> {
    return this.httpClient.get<TokenWithValidity>(`${environment.apiUrl}/transfer`)
  }


  public changePassword(
    password: string,
    old_password: string
  ): Observable<any> {
    return this.httpClient.put<any>(
      `${environment.apiUrl}/change_password`,
      {password, old_password}
    );
  }

  public get user$(): Observable<UserState> {
    return this.userQuery.user$ as any;
  }

  public refreshToken() {
    return this.httpClient.post<any>(`${environment.apiUrl}/refresh-token`, {
      access_token: this._auth.getToken()
    }).pipe(
      map((res) => {
        if (res.access_token) {
          this._auth.setDataInLocalStorage('token', res.access_token)
          return res.access_token;
        }
      })
    );
  }

  public async refreshTokenPromise(): Promise<string | undefined> {
    return firstValueFrom(
      this.httpClient.post<any>(`${environment.apiUrl}/refresh-token`, {
        access_token: this._auth.getToken()
      }).pipe(
        map((res) => {
          if (res.access_token) {
            this._auth.setDataInLocalStorage('token', res.access_token);
            return res.access_token;
          }
          return undefined;
        })
      )
    );
  }

}
