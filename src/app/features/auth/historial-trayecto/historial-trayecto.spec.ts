import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistorialTrayecto } from './historial-trayecto';

describe('HistorialTrayecto', () => {
  let component: HistorialTrayecto;
  let fixture: ComponentFixture<HistorialTrayecto>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistorialTrayecto]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HistorialTrayecto);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
