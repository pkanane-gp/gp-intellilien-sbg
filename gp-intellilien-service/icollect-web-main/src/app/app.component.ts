import { Component } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { environment } from '../environment/environment';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  constructor(private router: Router) {}

  title = 'icollect-web';
  apiUrl = environment.ICOLLECT_API_URL;

  ngOnInit() {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.init()
      }
    });
  }

  init() {
    const clonedWindow = window as any
    if (clonedWindow.UIhub) {
      clonedWindow.UIhub?.destroy()

      clonedWindow.UIhub.init()
    }

    const initUIcons = clonedWindow?.initUIcons as any
    initUIcons()
  }
}
