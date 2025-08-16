import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-tab',
  imports: [],
  template: `
    <div [class.d-none]="!active">
      <ng-content></ng-content>
    </div>
  `
})
export class TabComponent {
  @Input() title: string = '';
  active: boolean = false;
}
