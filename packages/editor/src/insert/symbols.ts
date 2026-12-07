export interface SymbolDef {
  char: string;
  name: string;
}
export interface SymbolCategory {
  id: string;
  label: string;
  symbols: SymbolDef[];
}

const s = (pairs: string): SymbolDef[] =>
  pairs.split("|").map((p) => {
    const [char, name] = p.split("~") as [string, string];
    return { char, name };
  });

/** A practical set for documents (not the whole of Unicode). */
export const defaultSymbols: SymbolCategory[] = [
  { id: "punct", label: "Punctuation", symbols: s("–~en dash|—~em dash|…~ellipsis|•~bullet|·~middle dot|‘~left single quote|’~right single quote|“~left double quote|”~right double quote|«~left guillemet|»~right guillemet|¡~inverted exclamation|¿~inverted question|§~section|¶~pilcrow|†~dagger|‡~double dagger|′~prime|″~double prime|‰~per mille|※~reference mark|⁂~asterism") },
  { id: "currency", label: "Currency", symbols: s("$~dollar|€~euro|£~pound|¥~yen|₹~rupee|₩~won|₽~ruble|₺~lira|₿~bitcoin|¢~cent|₫~dong|₱~peso|₦~naira|₴~hryvnia|₪~shekel|฿~baht") },
  { id: "math", label: "Math", symbols: s("±~plus minus|×~multiply|÷~divide|≠~not equal|≈~approximately|≤~less or equal|≥~greater or equal|∞~infinity|√~square root|∑~sum|∏~product|∫~integral|∂~partial|∆~increment|∇~nabla|∈~element of|∉~not element of|⊂~subset|∪~union|∩~intersection|∀~for all|∃~exists|¬~not|∧~and|∨~or|°~degree|µ~micro|π~pi|½~one half|¼~one quarter|¾~three quarters|²~superscript two|³~superscript three") },
  { id: "greek", label: "Greek", symbols: s("α~alpha|β~beta|γ~gamma|δ~delta|ε~epsilon|ζ~zeta|η~eta|θ~theta|λ~lambda|μ~mu|ξ~xi|ρ~rho|σ~sigma|τ~tau|φ~phi|χ~chi|ψ~psi|ω~omega|Γ~capital gamma|Δ~capital delta|Θ~capital theta|Λ~capital lambda|Σ~capital sigma|Φ~capital phi|Ψ~capital psi|Ω~capital omega") },
  { id: "arrows", label: "Arrows", symbols: s("←~left arrow|→~right arrow|↑~up arrow|↓~down arrow|↔~left right arrow|↕~up down arrow|⇐~left double arrow|⇒~right double arrow|⇔~left right double arrow|↩~return arrow|↪~hook arrow|⟶~long right arrow|➜~heavy arrow|↗~north east arrow|↘~south east arrow") },
  { id: "legal", label: "Legal & Marks", symbols: s("©~copyright|®~registered|™~trademark|℠~service mark|℗~sound recording|№~numero|℃~celsius|℉~fahrenheit|✓~check mark|✗~ballot x|★~star|☆~white star|♥~heart|♦~diamond|♣~club|♠~spade|☐~ballot box|☑~ballot box checked") },
];
