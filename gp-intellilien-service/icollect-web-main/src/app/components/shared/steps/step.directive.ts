import { Directive, ElementRef, Input } from '@angular/core';

@Directive({
  selector: '[name="x-step"]',
  standalone: true
})
export class StepDirective {
  @Input() title: string = '';
  
  constructor(public element: ElementRef) {}
}