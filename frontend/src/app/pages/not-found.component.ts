import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterModule],
  template: `
    <div style="min-height:80vh; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:2rem;">
      <h1 style="font-size:4rem; margin:0; color:var(--primary);">404</h1>
      <h2 style="margin:0.5rem 0;">Page Not Found</h2>
      <p style="color:var(--text-muted); margin-bottom:1.5rem;">The page you are looking for does not exist.</p>
      <a routerLink="/login" class="btn btn-primary">Go Home</a>
    </div>
  `
})
export class NotFoundComponent {}
