import { SuppliersComponent } from './suppliers/suppliers.component';
import { ProductsComponent } from './products/products.component';
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'ai-smart-search',
    loadComponent: () =>
      import('./ai-smart-search/ai-smart-search.component')
        .then(m => m.AiSmartSearchComponent)
  },
  { path: 'suppliers', component: SuppliersComponent },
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


