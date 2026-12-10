import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import {UserService} from "@app/services";
import { User, UserTokenInfo } from '@joeseln/types';
import {UserStore} from "@app/services/user/user.store";
import {UntypedFormBuilder, UntypedFormGroup, Validators} from '@angular/forms';
import {UntilDestroy, untilDestroyed} from '@ngneat/until-destroy';
import {TranslocoService} from '@jsverse/transloco';
import {ToastrService} from 'ngx-toastr';

@UntilDestroy()
@Component({
    selector: 'joeseln-profile-page',
    templateUrl: './profile.component.html',
    styleUrls: ['./profile.component.scss'],
    standalone: false
})

export class ProfilePageComponent implements OnInit {
  user: User | undefined;
  public loading = false;
  public tokens: UserTokenInfo[] = [];
  public tokensLoading = false;
  public tokensError = '';
  public creatingToken = false;
  public revokingTokens = new Set<string>();
  public createdToken = '';
  public tokenForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    validityDays: [365, [Validators.required, Validators.pattern(/^(7|30|90|365)$/)]],
  });

  public loadTokens(): void {
    this.tokensLoading = true;
    this.tokensError = '';
    this.user_service.listUserTokens().pipe(untilDestroyed(this)).subscribe({
      next: tokens => {
        this.tokens = tokens;
        this.tokensLoading = false;
      },
      error: () => {
        this.tokensLoading = false;
        this.tokensError = 'Unable to load tokens. Please try again.';
      },
    });
  }

  public createToken(): void {
    if (this.tokenForm.invalid || this.creatingToken || this.tokensLoading || this.createdToken) return;
    this.creatingToken = true;
    this.user_service.createUserToken(
      String(this.tokenForm.value.name).trim(), Number(this.tokenForm.value.validityDays)
    ).pipe(untilDestroyed(this)).subscribe({
      next: token => {
        const {id, name, created_at, expires_at, access_token} = token;
        this.tokens = [...this.tokens, {id, name, created_at, expires_at}];
        this.createdToken = access_token;
        this.tokenForm.reset({name: '', validityDays: 365});
        this.creatingToken = false;
      },
      error: () => {
        this.creatingToken = false;
        this.toastrService.error('Unable to create token. Please try again.');
      },
    });
  }

  public async copyToken(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.createdToken);
      this.toastrService.success('Token copied.');
    } catch {
      this.toastrService.error('Unable to copy. Select and copy the token manually.');
    }
  }

  public revokeToken(token: UserTokenInfo): void {
    if (this.revokingTokens.has(token.id) || !window.confirm(`Revoke token "${token.name}"? Access will stop immediately.`)) return;
    this.revokingTokens.add(token.id);
    this.user_service.revokeUserToken(token.id).pipe(untilDestroyed(this)).subscribe({
      next: () => {
        this.tokens = this.tokens.filter(item => item.id !== token.id);
        this.revokingTokens.delete(token.id);
        this.createdToken = '';
      },
      error: () => {
        this.revokingTokens.delete(token.id);
        this.toastrService.error('Unable to revoke token. Please try again.');
      },
    });
  }


  public form = this.fb.group(
    {
      oldPassword: [null, [Validators.required]],
      password: [null, [Validators.required, Validators.pattern('(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w\\s])\\S{8,16}')]],
      passwordConfirm: [null, [Validators.required, Validators.pattern('(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w\\s])\\S{8,16}')]],
    },
    {validators: [this.MustMatch('password', 'passwordConfirm')]}
  );


  constructor(private user_service: UserService,
              private readonly userStore: UserStore,
              private readonly fb: UntypedFormBuilder,
              private readonly cdr: ChangeDetectorRef,
              private readonly translocoService: TranslocoService,
              private readonly toastrService: ToastrService,
  ) {
  }

  ngOnInit(): void {
    this.getUserMe();
  }

  getUserMe(): void {
    this.user_service.getUserMe()
      .subscribe(user => {
          this.user = user
          this.userStore.update(() => ({user, loggedIn: Boolean(user)}));
          if (!user.admin) {
            this.loadTokens();
          }
        }
      );
  }

  private get f(): UntypedFormGroup['controls'] {
    return this.form.controls;
  }

  MustMatch(controlName: string, matchingControlName: string) {
    return (formGroup: UntypedFormGroup) => {
      const control = formGroup.controls[controlName];
      const matchingControl = formGroup.controls[matchingControlName];


      if (matchingControl.errors && !matchingControl.errors['mustmatch']) {
        return;
      }

      if (control.value !== matchingControl.value) {
        matchingControl.setErrors({mustmatch: true});
        return;
      }

      matchingControl.setErrors(null);
    };
  }

  public onSubmit(): void {
    if (this.loading || this.form.invalid) {
      return;
    }
    this.loading = true;

    this.user_service
      .changePassword(this.f['password'].value, this.f['oldPassword'].value)
      .pipe(untilDestroyed(this))
      .subscribe(
        () => {
          this.loading = false;
          this.form.reset();

          this.cdr.markForCheck();
          this.translocoService
            .selectTranslate('changePassword.success.toastr.passwordChanged')
            .pipe(untilDestroyed(this))
            .subscribe(passwordChanged => {
              this.toastrService.success(passwordChanged);
            });
        },
        error => {
          this.loading = false;
          if (error.status === 400) {
            this.toastrService.error(this.translocoService.translate('changePassword.incorrectOldPassword'));
          }
          this.cdr.markForCheck();
        }
      );
  }

}
