import { ProductsComponent } from './products/products.component';
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./login/login.component')
        .then(component => component.LoginComponent)
  },
  { path: 'products', component: ProductsComponent },
  { path: '**',
    redirectTo: 'login'
  }
];
