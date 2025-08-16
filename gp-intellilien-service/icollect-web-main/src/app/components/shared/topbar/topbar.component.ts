import { Component } from '@angular/core';
import Keycloak, { KeycloakTokenParsed } from 'keycloak-js';
import { environment } from '../../../../environment/environment';
import { v4 as uuidv4 } from 'uuid';
import { BranchesService } from '../../../services/branches/branches.service';
import { HelpersService } from '../../../services/shared/helpers.service';
import { catchError, EMPTY } from 'rxjs';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-topbar',
  imports: [CommonModule],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.css'
})
export class TopbarComponent {
  authUser: KeycloakTokenParsed | undefined
  branchName: string = '';
  isFetchingBranch: boolean = false;

  constructor(
    private readonly keycloak: Keycloak,
    private branchesService: BranchesService,
    private helpers: HelpersService,
  ) {
    this.authUser = keycloak.tokenParsed;
  }

  ngOnInit() {
    this.getUsersBranch(this.authUser?.['branchCode'] || '')
  }

  getUsersBranch(branchCode: string) {
    this.isFetchingBranch = true;

    let url = `${environment.ICOLLECT_API_URL}/branches?searchBy=code:${branchCode}&traceId=${uuidv4()}`

    this.branchesService
      .getBranches(url, {}).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Branches", "error")
          this.isFetchingBranch = false;
          return EMPTY
        })
      ).subscribe((data: any) => {
        this.branchName = data?.data?.[0]?.name || '';
        this.isFetchingBranch = false;
      })
  }

  logout() {
    this.keycloak.logout();
  }

}
