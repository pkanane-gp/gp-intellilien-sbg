import { Component } from '@angular/core';
import { RouterLink, RouterModule } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent {
  appVersion: string = '--.--';
  appEnvironment: string = '--';

  ngOnInit() {
    fetch('version.json')
      .then(response => response.json())
      .then(data => {
        this.appVersion = data.version;
        this.appEnvironment = data.environment;
      })
      .catch(error => {
        console.error('Error fetching version data:', error);
      });
  }
}
