import {Injectable} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {throwError} from 'rxjs';
import {LogoutService} from "@app/services";
import {ToastrService} from 'ngx-toastr';
import {TranslocoService} from '@jsverse/transloco';


@Injectable({
  providedIn: 'root'
})
export class ErrorserviceService {

  constructor(private readonly toastr: ToastrService, private readonly transloco: TranslocoService) {
  }


  public handleError(error: HttpErrorResponse, auth_guard: LogoutService) {
    if (error.status === 0) {
      // A client-side or network error occurred. Handle it accordingly.
      console.error('An error occurred:', error.error);
    }
    return throwError(() => error);
  }

}
