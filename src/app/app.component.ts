import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html'
})
export class AppComponent {
  menuOpen = false;
  activeCountry: string | null = null;
  readonly objectives = [
    { id: 'O1', text: 'Fabrication of monocrystalline diamond needle arrays on silicon substrates with tip sizes of 10–100 nm and inter-needle spacing of 200–1000 nm, incorporating SiV⁻ and NV⁻ centers at a defined distance (tens of nanometers) from each other to avoid their interaction.' },
    { id: 'O2', text: 'Development of a calibration technique for diamond needle arrays using optical super-resolved imaging (STORM-ODMR) of NV⁻/SiV⁻ properties (position, ZPL, spin resonance frequencies, photon rates).' },
    { id: 'O3', text: 'Experimental demonstration of super-resolved multimodal sensing (fluctuating magnetic fields, constant electric fields, temperature, pH, ROS concentration) in a modelled environment.' },
    { id: 'O4', text: 'Experimental demonstration of super-resolved multimodal sensing, including fluctuating magnetic fields, static electric fields, temperature, pH, and ROS on both sides of the plasma membrane in living cells, provided the chip is appropriately and biocompatibly functionalized.' }
  ];
  readonly partners = [
    { code: 'DE', acronym: 'UULM', person: 'Fedor Jelezko', role: 'Project coordinator', country: 'Germany', color: '#55B6E5', university: 'Ulm University', url: 'https://www.uni-ulm.de/', image: 'assets/images/Photo_Fedor_Jelezko.jpg', logo: 'assets/images/Parner-logo-uni-ulm-Germany.svg' },
    { code: 'FI', acronym: 'UEF', person: 'Polina Kuzhir', role: 'Principal investigator', country: 'Finland', color: '#E7A000', university: 'University of Eastern Finland', url: 'https://www.uef.fi/en', image: 'assets/images/Photo_Polina_Kuzhir.jpg', logo: 'assets/images/partner_logo_uef_finland.png' },
    { code: 'LT', acronym: 'FTMC', person: 'Vidmantas Gulbinas', role: 'Principal investigator', country: 'Lithuania', color: '#42C6A0', university: 'Center for Physical Sciences and Technology', url: 'https://www.ftmc.lt/en/', image: 'assets/images/Photo_Vidmantas_Gulbinas.jpg', logo: 'assets/images/Partner-logo-Lituania.svg' },
    { code: 'CZ', acronym: 'UOCHB', person: 'Petr Cigler', role: 'Principal investigator', country: 'Czechia', color: '#D986B1', university: 'Institute of Organic Chemistry and Biochemistry', url: 'https://www.uochb.cz/en', image: 'assets/images/Photo_Petr_Cigler.png', logo: 'assets/images/partner_logo_Czechia.svg' }
  ];
  readonly publications = [
    { title: 'Advanced Functional Materials (2026)', summary: 'Diamond nanoneedle arrays for high-sensitivity quantum sensing with enhanced spatial resolution.', url: 'https://advanced.onlinelibrary.wiley.com/doi/10.1002/adfm.202520907', image: 'assets/images/publication-1-placeholder.svg' },
    { title: 'Science Advances (2025)', summary: 'Multi-parameter quantum sensing using diamond color centers in nanostructures.', url: 'https://www.science.org/doi/10.1126/sciadv.adq6836', image: 'assets/images/publication-2-placeholder.svg' },
    { title: 'Physical Review Research (2025)', summary: 'Coherent control and readout of color centers in diamond nanoneedles for sensing applications.', url: 'https://link.aps.org/doi/10.1103/t48h-6hcf', image: 'assets/images/publication-3-placeholder.svg' }
  ];
}