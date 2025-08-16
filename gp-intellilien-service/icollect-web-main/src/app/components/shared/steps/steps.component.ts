import { AfterContentInit, Component, ContentChildren, Input, OnChanges, QueryList, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StepDirective } from './step.directive';

@Component({
  selector: 'app-steps',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './steps.component.html',
})

export class StepsComponent implements OnChanges, AfterContentInit {
  @Input() active: number = 0;
  @ContentChildren(StepDirective) stepElements!: QueryList<StepDirective>;
  
  activeIndex: number = 0;
  steps: { title: string, content: string }[] = [];
  
  ngAfterContentInit() {
    this.updateSteps();
    
    // Listen for changes in the content children
    this.stepElements.changes.subscribe(() => {
      this.updateSteps();
    });
  }
  
  ngOnChanges(changes: SimpleChanges) {
    if (changes['active']) {
      // Convert to number
      this.activeIndex = Number(this.active);
      
      // Ensure activeIndex is within valid range
      if (this.activeIndex < 0) {
        this.activeIndex = 0;
      }
    }
  }
  
  private updateSteps() {
    if (this.stepElements) {
      this.steps = this.stepElements.map(step => ({
        title: step.title,
        content: step.element.nativeElement.textContent?.trim() || ''
      }));
    }
  }
}