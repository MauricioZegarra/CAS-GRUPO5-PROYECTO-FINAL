"""Referencias comunes. Los datos de los artículos se tomaron de Crossref. Cada documento numera solo las que cita, en orden."""
import re

R = {
    "oms": ("World Health Organization, *Adherence to long-term therapies: evidence for action*. Geneva: WHO, 2003.", "https://iris.who.int/handle/10665/42682"),
    "inei_salud": ("Instituto Nacional de Estadística e Informática, *Situación de la población adulta mayor: informe técnico, abril-junio 2025*. Lima: INEI, 2025.", "https://www.inei.gob.pe/media/MenuRecursivo/boletines/informetecnico_situacionpoblacionadultamayor_iit25.pdf"),
    "inei_tic": ("Instituto Nacional de Estadística e Informática, *Estadísticas de las tecnologías de información y comunicación en los hogares, tercer trimestre 2025*. Lima: INEI, 2025.", "https://www.inei.gob.pe/media/MenuRecursivo/boletines/tic-iii-trimestre_2025_1.pdf"),
    "25010": ("*Systems and software engineering: SQuaRE: Product quality model*, ISO/IEC 25010:2023.", "https://www.iso.org/standard/78176.html"),
    "25040": ("*Systems and software engineering: SQuaRE: Quality evaluation framework*, ISO/IEC 25040:2024.", "https://www.iso.org/standard/83467.html"),
    "29119": ("*Software and systems engineering: Software testing: Part 4: Test techniques*, ISO/IEC/IEEE 29119-4:2021.", "https://www.iso.org/standard/79430.html"),
    "29148": ("*Systems and software engineering: Life cycle processes: Requirements engineering*, ISO/IEC/IEEE 29148:2018.", "https://www.iso.org/standard/72089.html"),
    "730": ("*IEEE Standard for Software Quality Assurance Processes*, IEEE Std 730-2014.", "https://standards.ieee.org/ieee/730/5284/"),
    "1044": ("*IEEE Standard Classification for Software Anomalies*, IEEE Std 1044-2009.", "https://standards.ieee.org/ieee/1044/4607/"),
    "14971": ("*Medical devices: Application of risk management to medical devices*, ISO 14971:2019.", "https://www.iso.org/standard/72704.html"),
    "cmmi": ("ISACA, *CMMI Model V3.0*, 2023.", "https://cmmiinstitute.com/cmmi"),
    "wcag": ("World Wide Web Consortium, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation, 2023.", "https://www.w3.org/TR/WCAG22/"),
    "masvs": ("OWASP Foundation, *Mobile Application Security Verification Standard*.", "https://mas.owasp.org/MASVS/"),
    "ley": ("Congreso de la República del Perú, *Ley N.º 29733, Ley de Protección de Datos Personales*; reglamento: Decreto Supremo N.º 016-2024-JUS.", "https://www.gob.pe/institucion/anpd/normas-legales/6554453-16-2024-jus"),
    "grundy": ("Q. Grundy, K. Chiu, F. Held, A. Continella, L. Bero, and R. Holz, “Data sharing practices of medicines related apps and the mobile ecosystem: traffic, content, and network analysis,” *BMJ*, vol. 364, art. l920, 2019.", "https://doi.org/10.1136/bmj.l920"),
    "armitage": ("L. C. Armitage, A. Kassavou, and S. Sutton, “Do mobile device apps designed to support medication adherence demonstrate efficacy? A systematic review of randomised controlled trials, with meta-analysis,” *BMJ Open*, vol. 10, no. 1, art. e032045, 2020.", "https://doi.org/10.1136/bmjopen-2019-032045"),
    "lanke": ("V. Lanke, K. Trimm, B. Habib, and R. Tamblyn, “Evaluating the effectiveness of mobile apps on medication adherence for chronic conditions: systematic review and meta-analysis,” *Journal of Medical Internet Research*, vol. 27, art. e60822, 2025.", "https://doi.org/10.2196/60822"),
    "shen": ("C. Shen *et al.*, “Mobile apps for drug–drug interaction checks in Chinese app stores: systematic review and content analysis,” *JMIR mHealth and uHealth*, vol. 9, no. 6, art. e26262, 2021.", "https://doi.org/10.2196/26262"),
    "bhatta": ("A. Bhattacharya and J. F. Florez-Arango, “Investigating the quality of mobile apps for drug-drug interaction management using the Mobile App Rating Scale and k-means clustering,” *JMIR mHealth and uHealth*, vol. 13, art. e65927, 2025.", "https://doi.org/10.2196/65927"),
    "inoz": ("L. Inozemtseva and R. Holmes, “Coverage is not strongly correlated with test suite effectiveness,” in *Proc. 36th Int. Conf. Software Engineering (ICSE)*, 2014, pp. 435–445.", "https://doi.org/10.1145/2568225.2568271"),
    "just": ("R. Just, D. Jalali, L. Inozemtseva, M. D. Ernst, R. Holmes, and G. Fraser, “Are mutants a valid substitute for real faults in software testing?” in *Proc. 22nd ACM SIGSOFT Int. Symp. Foundations of Software Engineering (FSE)*, 2014, pp. 654–665.", "https://doi.org/10.1145/2635868.2635929"),
    "chekam": ("T. T. Chekam, M. Papadakis, Y. Le Traon, and M. Harman, “An empirical study on mutation, statement and branch coverage fault revelation that avoids the unreliable clean program assumption,” in *Proc. 39th Int. Conf. Software Engineering (ICSE)*, 2017, pp. 597–608.", "https://doi.org/10.1109/ICSE.2017.61"),
    "nieder": ("R. Niedermayr, E. Juergens, and S. Wagner, “Will my tests tell me if I break this code?” in *Proc. Int. Workshop on Continuous Software Evolution and Delivery (CSED)*, 2016, pp. 23–29.", "https://doi.org/10.1145/2896941.2896944"),
    "vera": ("O. L. Vera-Pérez, B. Danglot, M. Monperrus, and B. Baudry, “A comprehensive study of pseudo-tested methods,” *Empirical Software Engineering*, vol. 24, no. 3, pp. 1195–1225, 2019.", "https://doi.org/10.1007/s10664-018-9653-2"),
    "jia": ("Y. Jia and M. Harman, “An analysis and survey of the development of mutation testing,” *IEEE Transactions on Software Engineering*, vol. 37, no. 5, pp. 649–678, 2011.", "https://doi.org/10.1109/TSE.2010.62"),
    "mackay": ("D. J. C. MacKay, “The evidence framework applied to classification networks,” *Neural Computation*, vol. 4, no. 5, pp. 720–736, 1992.", "https://doi.org/10.1162/neco.1992.4.5.720"),
    "smith": ("R. Smith, “An overview of the Tesseract OCR engine,” in *Proc. 9th Int. Conf. Document Analysis and Recognition (ICDAR)*, 2007, pp. 629–633.", "https://doi.org/10.1109/ICDAR.2007.4376991"),
    "nelson": ("S. J. Nelson, K. Zeng, J. Kilbourne, T. Powell, and R. Moore, “Normalized names for clinical drugs: RxNorm at 6 years,” *Journal of the American Medical Informatics Association*, vol. 18, no. 4, pp. 441–448, 2011.", "https://doi.org/10.1136/amiajnl-2011-000116"),
    "c3pi": ("U.S. National Library of Medicine, *Computational Photography Project for Pill Identification (C3PI)*.", "https://data.lhncbc.nlm.nih.gov/public/Pills/"),
    "openfda": ("U.S. Food and Drug Administration, *openFDA: drug labeling API*.", "https://open.fda.gov/apis/drug/label/"),
    "fhir": ("HL7 International, *FHIR Release 4*.", "https://hl7.org/fhir/R4/"),
    "ical": ("B. Desruisseaux, Ed., *Internet Calendaring and Scheduling Core Object Specification (iCalendar)*, RFC 5545, IETF, 2009.", "https://www.rfc-editor.org/rfc/rfc5545"),
    "android": ("Google, *Schedule alarms*, Android Developers.", "https://developer.android.com/develop/background-work/services/alarms"),
    "play": ("Google, *App testing requirements for new personal developer accounts*, Play Console Help.", "https://support.google.com/googleplay/android-developer/answer/14151465"),
    "aenor": ("AENOR, *Certificación de la calidad del producto software, ISO/IEC 25000*.", "https://www.aenor.com/en/certificacion/empresas/tecnologias-de-la-informacion/producto-software"),
    "repo": ("Grupo 5, *MediFácil: source code, tests, data and quality evidence*, version 2.0.0, 2026.", "https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL"),
}


class Citas:
    """Cambia {oms,lanke} por [1], [2] según el orden de aparición."""
    def __init__(self):
        self.orden = []

    def __call__(self, texto):
        def uno(m):
            claves = m[1].split(",")
            for k in claves:
                if k not in R:
                    raise KeyError(k)
                if k not in self.orden:
                    self.orden.append(k)
            return ", ".join(f"[{self.orden.index(k) + 1}]" for k in claves)
        return re.sub(r"\{([a-z0-9_,]+)\}", uno, texto)

    def lista(self):
        return [(i + 1, *R[k]) for i, k in enumerate(self.orden)]
