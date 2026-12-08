import { Component } from '@angular/core';
import { EarthBulbComponent } from './earth-bulb/earth-bulb.component';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, EarthBulbComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  onSubmit(): void {
    console.log('Login submitted');
  }
}
