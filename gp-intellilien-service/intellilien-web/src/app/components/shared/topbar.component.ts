import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav class="navbar sticky">
      <ul>
        <li class="no-separator d-none">
          <a href="javascript:void(0);">
            <div class="badge-container">
              <span class="u-icon u-icon-24 text-grey-normal">o-bell</span>
              <span class="badge badge-small" style="--margin-left: -10px; --margin-top: 0px;">3</span>
            </div>
          </a>
        </li>
        <li><span class="text-grey-dark" style="min-width: 150px;">Head Office</span></li>
        <li><span>admin.user</span></li>
        <li>
          <a href="javascript:void(0);" class="flex gap-4px">
            <span class="u-icon u-icon-24 text-primary-normal">user</span>
            <span class="u-icon text-primary-normal">o-chevron-down</span>
          </a>
          <ul>
            <li class="border-bottom">
              <div data-layout="col: max-content 1fr" class="gap-1 align-center">
                <span class="u-icon u-icon-48 text-primary-normal">user</span>
                <div>
                  <span class="text-bold">Admin User</span>
                  <p>System Administrator</p>
                </div>
              </div>
            </li>
            <li>
              <div data-layout="col: max-content 1fr" class="gap-3 align-center pointer">
                <span class="u-icon u-icon-24 text-error-normal">o-sign-out</span>
                <span class="text-bold text-error-normal">Logout</span>
              </div>
            </li>
          </ul>
        </li>
      </ul>
    </nav>
  `,
  styles: []
})
export class TopbarComponent {
}