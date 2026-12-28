import { Component, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  private readonly http = inject(HttpClient);
  isAdminPage = window.location.pathname.replace(/\/$/, '') === '/admin';
  isLegalPage = window.location.pathname.replace(/\/$/, '') === '/legal';
  isAdmin = false;
  adminEmail = '';
  loginEmail = '';
  loginPassword = '';
  loginError = '';
  csrfToken = '';
  cookieChoice: 'accepted' | 'declined' | null = this.readConsent();
  showCookieBanner = false;
  readonly editing: Record<string, boolean> = {};
  readonly editDrafts: Record<string, { title: string; summary: string; order: number; file: File | null }> = {};
  apiError = '';
  draggedPublicationId: string | null = null;
  isSavingPublicationOrder = false;

  startPublicationDrag(publicationId: string, event: DragEvent): void {
    if (!this.isAdmin || this.isSavingPublicationOrder) {
      event.preventDefault();
      return;
    }
    this.draggedPublicationId = publicationId;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', publicationId);
    }
  }

  allowPublicationDrop(event: DragEvent): void {
    if (this.isAdmin && this.draggedPublicationId && !this.isSavingPublicationOrder) {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    }
  }

  endPublicationDrag(): void {
    this.draggedPublicationId = null;
  }

  async dropPublication(targetId: string, event: DragEvent): Promise<void> {
    event.preventDefault();
    const sourceId = this.draggedPublicationId || event.dataTransfer?.getData('text/plain');
    this.draggedPublicationId = null;
    if (!this.isAdmin || !sourceId || sourceId === targetId || this.isSavingPublicationOrder) return;

    const reordered = [...this.publications];
    const fromIndex = reordered.findIndex(item => item.id === sourceId);
    const toIndex = reordered.findIndex(item => item.id === targetId);
    if (fromIndex < 0 || toIndex < 0) return;

    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    this.publications = reordered;
    this.isSavingPublicationOrder = true;

    try {
      for (let index = 0; index < reordered.length; index++) {
        const publication = reordered[index];
        const form = new FormData();
        form.append('title', publication.title);
        form.append('summary', publication.summary);
        form.append('order', String(index + 1));
        await firstValueFrom(this.http.put('/api/publications/' + encodeURIComponent(publication.id), form, {
          headers: { 'X-CSRF-TOKEN': this.csrfToken }
        }));
        publication.order = index + 1;
      }
    } catch {
      this.apiError = 'Could not save the new publication order. The previous order has been restored.';
      await this.loadPublications();
    } finally {
      this.isSavingPublicationOrder = false;
    }
  }
  showCreatePublication = false;
  createPublicationError = '';
  newPublication: { title: string; summary: string; url: string; order: number | null; file: File | null } =
    { title: '', summary: '', url: '', order: null, file: null };
  ngOnInit(): void {
    this.showCookieBanner = this.cookieChoice === null && !this.isAdminPage && !this.isLegalPage;
    this.loadPublications();
    this.refreshAuth();
  }
  async loadPublications(): Promise<void> {
    try {
      const data = await firstValueFrom(this.http.get<any[]>('/api/publications'));
      this.publications = (data ?? []).map(item => ({
        ...item,
        image: item.imageFile ? '/api/publications/' + item.id + '/image' : item.image,
        imageAlt: item.imageAlt || item.title
      }));
    } catch { this.apiError = 'Publication service is unavailable. Showing the currently published articles.'; }
  }
  async getCsrf(): Promise<void> {
    const result = await firstValueFrom(this.http.get<{token:string}>('/api/auth/csrf'));
    this.csrfToken = result.token;
  }
  async refreshAuth(): Promise<void> {
    try {
      const result = await firstValueFrom(this.http.get<{authenticated:boolean;email:string}>('/api/auth/me'));
      this.isAdmin = result.authenticated; this.adminEmail = result.email || '';
      if (this.isAdmin) await this.getCsrf();
    } catch { this.isAdmin = false; }
  }
  async login(): Promise<void> {
    this.loginError = '';
    try {
      await this.getCsrf();
      const result = await firstValueFrom(this.http.post<{email:string}>('/api/auth/login',
        { email: this.loginEmail, password: this.loginPassword }, { headers: { 'X-CSRF-TOKEN': this.csrfToken } }));
      this.isAdmin = true; this.adminEmail = result.email; this.loginPassword = '';
      await this.getCsrf();
    } catch { this.loginError = 'The email or password is incorrect, or the API is unavailable.'; }
  }
  async logout(): Promise<void> {
    try { await firstValueFrom(this.http.post('/api/auth/logout', {}, { headers: { 'X-CSRF-TOKEN': this.csrfToken } })); }
    finally { this.isAdmin = false; this.adminEmail = ''; window.location.href = '/'; }
  }
  beginEdit(publication: any): void {
    this.editing[publication.id] = true;
    this.editDrafts[publication.id] = { title: publication.title, summary: publication.summary, order: publication.order ?? 1, file: null };
  }
  setEditFile(id: string, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] || null;
    if (this.editDrafts[id]) this.editDrafts[id].file = file;
  }
  async savePublication(publication: any): Promise<void> {
    const draft = this.editDrafts[publication.id]; if (!draft) return;
    try {
      const form = new FormData(); form.append('title', draft.title); form.append('summary', draft.summary); form.append('order', String(draft.order));
      if (draft.file) form.append('image', draft.file);
      await firstValueFrom(this.http.put('/api/publications/' + publication.id, form, { headers: { 'X-CSRF-TOKEN': this.csrfToken } }));
      await this.loadPublications(); this.editing[publication.id] = false;
    } catch { this.apiError = 'Could not save this publication. Check the image format and size (maximum 5 MB).'; }
  }
  async deletePublication(publication: any): Promise<void> {
    const confirmed = window.confirm(
      'Delete "' + publication.title + '"? This will permanently remove the publication and its image.'
    );
    if (!confirmed) return;

    try {
      await firstValueFrom(this.http.delete('/api/publications/' + encodeURIComponent(publication.id), {
        headers: { 'X-CSRF-TOKEN': this.csrfToken }
      }));
      delete this.editing[publication.id];
      delete this.editDrafts[publication.id];
      await this.loadPublications();
    } catch (error: any) {
      this.apiError = error?.status === 404
        ? 'This publication no longer exists.'
        : 'Could not delete the publication. Please try again.';
    }
  }
  setNewPublicationFile(event: Event): void {
    this.newPublication.file = (event.target as HTMLInputElement).files?.[0] || null;
  }
  async createPublication(): Promise<void> {
    this.createPublicationError = '';
    const draft = this.newPublication;
    if (!draft.file) {
      this.createPublicationError = 'Please select a publication image.';
      return;
    }
    const form = new FormData();
    form.append('title', draft.title);
    form.append('summary', draft.summary);
    form.append('url', draft.url);
    if (draft.order !== null) form.append('order', String(draft.order));
    form.append('image', draft.file);
    try {
      await firstValueFrom(this.http.post('/api/publications', form, {
        headers: { 'X-CSRF-TOKEN': this.csrfToken }
      }));
      this.newPublication = { title: '', summary: '', url: '', order: null, file: null };
      this.showCreatePublication = false;
      await this.loadPublications();
    } catch (error: any) {
      this.createPublicationError = error?.error?.message || 'Could not create the publication. Check the URL and image (JPG, PNG or WebP; maximum 5 MB).';
    }
  }
  private readConsent(): 'accepted' | 'declined' | null {
    const match = document.cookie.match(/(?:^|; )multiqs-consent=(accepted|declined)(?:;|$)/);
    return match ? match[1] as 'accepted' | 'declined' : null;
  }
  setConsent(choice: 'accepted' | 'declined'): void {
    this.cookieChoice = choice;
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = 'multiqs-consent=' + choice + '; Max-Age=31536000; Path=/; SameSite=Lax' + secure;
    this.showCookieBanner = false;
  }
  openCookieSettings(): void { this.showCookieBanner = true; }

  navigateToSection(event: Event, sectionId: string): void {
    event.preventDefault();
    this.menuOpen = false;

    const section = document.getElementById(sectionId);
    if (!section) return;

    history.replaceState(null, '', '#' + sectionId);
    section.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  menuOpen = false;
  activeCountry: string | null = null;
  readonly objectives = [
    { id: 'O1', text: 'Fabrication of monocrystalline diamond needle arrays on silicon substrates with tip sizes of 10–100 nm and inter-needle spacing of 200–1000 nm, incorporating SiV⁻ and NV⁻ centers at a defined distance (tens of nanometers) from each other to avoid their interaction.' },
    { id: 'O2', text: 'Development of a calibration technique for diamond needle arrays using optical super-resolved imaging (STORM-ODMR) of NV⁻/SiV⁻ properties (position, ZPL, spin resonance frequencies, photon rates).' },
    { id: 'O3', text: 'Experimental demonstration of super-resolved multimodal sensing (fluctuating magnetic fields, constant electric fields, temperature, pH, ROS concentration) in a modelled environment.' },
    { id: 'O4', text: 'Experimental demonstration of super-resolved multimodal sensing, including fluctuating magnetic fields, static electric fields, temperature, pH, and ROS on both sides of the plasma membrane in living cells, provided the chip is appropriately and biocompatibly functionalized.' }
  ];
  readonly partners = [
    { acronym: 'UULM', person: 'Fedor Jelezko', role: 'Project coordinator', country: 'Germany', color: '#55B6E5', university: 'Ulm University', url: 'https://www.uni-ulm.de/', image: 'assets/images/Photo_Fedor_Jelezko.jpg', logo: 'assets/images/Parner-logo-uni-ulm-Germany.svg' },
    { acronym: 'UEF', person: 'Polina Kuzhir', role: 'Principal investigator', country: 'Finland', color: '#E7A000', university: 'University of Eastern Finland', url: 'https://www.uef.fi/en', image: 'assets/images/Photo_Polina_Kuzhir.jpg', logo: 'assets/images/partner_logo_uef_finland.png' },
    { acronym: 'FTMC', person: 'Vidmantas Gulbinas', role: 'Principal investigator', country: 'Lithuania', color: '#42C6A0', university: 'Center for Physical Sciences and Technology', url: 'https://www.ftmc.lt/en/', image: 'assets/images/Photo_Vidmantas_Gulbinas.jpg', logo: 'assets/images/Partner-logo-Lituania.svg' },
    { acronym: 'UOCHB', person: 'Petr Cigler', role: 'Principal investigator', country: 'Czechia', color: '#D986B1', university: 'Institute of Organic Chemistry and Biochemistry', url: 'https://www.uochb.cz/en', image: 'assets/images/Photo_Petr_Cigler.png', logo: 'assets/images/partner_logo_Czechia.svg' }
  ];
  publications: any[] = [
    {
      title: 'Adv.Funct.Mater.36,e20907(2026).',
      image: '/assets/images/High-Pressure Nanodiamond Transformation Lab-1.png',
      imageAlt: 'High-pressure transformation of non-luminescent diamond into NV-centre nanodiamonds',
      url: 'https://advanced.onlinelibrary.wiley.com/doi/10.1002/adfm.202520907',
      summary: 'Nanodiamonds with nitrogen vacancy (NV) centers are a promising workhorse for myriad applications, from quantum sensing to bioimaging. However, despite two decades of extensive research, their use remains limited by the lack of scalable methods to produce quantum-grade material. While traditional NV-production methods involve multi-step irradiation and annealing processes, a fundamentally different approach is presented here based on a single-step high-temperature plastic deformation. It enables industrial-scale yield of high-quality luminescent nanodiamonds while significantly reducing production time and costs. Utilizing a unique cubic press apparatus capable of reaching higher temperatures and pressures, 50-nm luminescent nanodiamonds with outstanding optical and spin properties are achieved in a single step from non-luminescent material. Compared to electron-irradiated nanodiamonds, i.e., common commercially available material, this method yields NV centers with significantly improved charge stability, T1 relaxation times approaching 1 ms, and a ≈5-fold enhancement in optical Rabi contrast. What this streamlined process produces in one week would require more than 40 years by current irradiation and annealing methods. Scalable, quantum-grade nanodiamonds are thus unlocked, providing the missing link for their widespread adoption.'
    },
    {
      title: 'Sci.Adv.11,sciadv.adq6836(2025).',
      image: '/assets/images/Hyperpolarized Diamond Nanocrystal NMR-2.png',
      imageAlt: 'NV-centre diamond nanocrystals and nuclear hyperpolarization for NMR',
      url: 'https://www.science.org/doi/10.1126/sciadv.adq6836',
      summary: 'Nuclear hyperpolarization is a known method to enhance the signal in nuclear magnetic resonance (NMR) by orders of magnitude. The present work addresses the 13C hyperpolarization in diamond micro- and nanoparticles, using the optically pumped nitrogen-vacancy center (NV) to polarize 13C spins at room temperature. Consequences of the small particle size are mitigated by using a combination of surface treatment improving the 13C relaxation (T1) time, as well as that of NV, and applying a technique for NV illumination based on a microphotonic structure. Adjustments to the dynamical nuclear polarization sequence (PulsePol) are performed, as well as slow sample rotation, to improve the NV-13C polarization transfer rate. The hyperpolarized 13C NMR signal is observed in particles of 2-micrometer and 100-nanometer median sizes, with enhancements over the thermal signal (at 0.29-tesla magnetic field) of 1500 and 940, respectively. The present demonstration of room-temperature hyperpolarization anticipates the development of agents based on nanoparticles for sensitive magnetic resonance applications.'
    },
    {
      title: 'Phys.Rev.Research7,033065(2025).',
      image: '/assets/images/Neon Quantum Localization Infographic-3.png',
      imageAlt: 'Quantum metrology and single-molecule localization microscopy',
      url: 'https://journals.aps.org/prresearch/abstract/10.1103/t48h-6hcf',
      summary: 'A group of techniques known by the general name of single-molecule localization microscopy reaches a nanometer-scale spatial resolution of point light emitters, well below the diffraction limit of traditional microscopy. The key feature of these techniques is blinking, alternation of bright and dark states, of each emitter so that no more than one emitter is bright within the width of the point-spread function of the microscope during a time sufficient for its localization. We give a formulation of the optical part of these techniques in terms of quantum metrology, where the limit of precision is determined by the Fisher information on the emitters\' positions contained in the measurement data. We show that the advantage in resolution provided by making the emitters blink is a consequence of the fundamental property of Fisher information, its convexity. In particular, we prove the weak matrix convexity and the trace convexity of the Fisher information matrix—two fundamental results in the multiparameter estimation theory. We show also that the advantage in information is inherent to the quantum state of light itself before the measurement and is related to the convexity of the quantum Fisher information matrix.'
    }
  ];
}