// ===== util =====
function setBtnState(btn, state, text){
  btn.dataset.state = state;
  btn.textContent = text;
}

async function copyFromTargetId(targetId){
  const clean = (targetId || "").trim().replace(/^#/, "");
  const el = document.getElementById(clean);
  if(!el) throw new Error("Bloc introuvable");

  const clone = el.cloneNode(true);
  clone.querySelectorAll(".prompt").forEach(p => p.remove());

  let text = clone.textContent || "";
  text = text.replace(/^\s+\n/gm, "\n");
  text = text.replace(/^\n+|\n+$/g, "");

  await navigator.clipboard.writeText(text);
}

// ===== copy buttons =====
function wireCopyButtons(){
  document.querySelectorAll(".copybtn").forEach(btn => {
    const targetId = btn.getAttribute("data-copy-target");
    btn.addEventListener("click", async () => {
      try{
        await copyFromTargetId(targetId);
        setBtnState(btn, "ok", "Copié");
        setTimeout(() => setBtnState(btn, "", "Copier"), 1200);
      }catch(e){
        setBtnState(btn, "err", "Erreur");
        setTimeout(() => setBtnState(btn, "", "Copier"), 1400);

        const clean = (targetId || "").trim().replace(/^#/, "");
        const el = document.getElementById(clean);
        if(el){
          const range = document.createRange();
          range.selectNodeContents(el);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
    });
  });
}

// ===== proofs (captures) =====
function storageKeyForProof(id){ return `proof:${id}`; }

function setProofImage(proofEl, dataUrl){
  const img = proofEl.querySelector(".proofImg");
  const empty = proofEl.querySelector(".proofEmpty");
  if(!img || !empty) return;

  if(dataUrl){
    img.src = dataUrl;
    img.style.display = "";
    empty.style.display = "none";
  }else{
    img.removeAttribute("src");
    img.style.display = "none";
    empty.style.display = "";
  }
}

function wireProofBlocks(){
  document.querySelectorAll(".proof[data-proof-id]").forEach(proofEl => {
    const id = proofEl.getAttribute("data-proof-id");
    const btnCap = proofEl.querySelector(".btnCapture");
    const btnClr = proofEl.querySelector(".btnClear");
    const file = proofEl.querySelector(".proofFile");

    try{
      const saved = localStorage.getItem(storageKeyForProof(id));
      if(saved) setProofImage(proofEl, saved);
    }catch(_e){}

    if(btnCap && file){
      btnCap.addEventListener("click", () => file.click());
      file.addEventListener("change", () => {
        const f = file.files && file.files[0];
        if(!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          setProofImage(proofEl, dataUrl);
          try{ localStorage.setItem(storageKeyForProof(id), dataUrl); }catch(_e){}
        };
        reader.readAsDataURL(f);
      });
    }

    if(btnClr){
      btnClr.addEventListener("click", () => {
        setProofImage(proofEl, null);
        if(file) file.value = "";
        try{ localStorage.removeItem(storageKeyForProof(id)); }catch(_e){}
      });
    }
  });
}

// ===== team block =====
function teamKey(){ return "team:members"; }

function getTeamMembersFromInputs(){
  const ids = ["m1","m2","m3","m4"];
  return ids.map(id => (document.getElementById(id)?.value || "").trim()).filter(Boolean);
}

function renderTeamPrint(){
  const box = document.getElementById("teamPrint");
  if(!box) return;
  const members = getTeamMembersFromInputs();
  if(members.length === 0){
    box.innerHTML = '<div class="team-print-empty">Aucun nom saisi.</div>';
    return;
  }
  box.innerHTML = `
    <div class="team-print-title">Équipe</div>
    <ol class="team-print-list">
      ${members.map(m => `<li>${escapeHtml(m)}</li>`).join("")}
    </ol>
  `;
}

function saveTeam(){
  try{
    localStorage.setItem(teamKey(), JSON.stringify(getTeamMembersFromInputs()));
  }catch(_e){}
}

function restoreTeam(){
  let members = [];
  try{
    members = JSON.parse(localStorage.getItem(teamKey()) || "[]");
    if(!Array.isArray(members)) members = [];
  }catch(_e){ members = []; }

  const ids = ["m1","m2","m3","m4"];
  ids.forEach((id, idx) => {
    const el = document.getElementById(id);
    if(el) el.value = members[idx] || "";
  });
  renderTeamPrint();
}

function wireTeam(){
  if(!document.getElementById("team")) return;
  restoreTeam();
  ["m1","m2","m3","m4"].forEach(id => {
    const el = document.getElementById(id);
    if(!el) return;
    el.addEventListener("input", () => {
      saveTeam();
      renderTeamPrint();
    });
  });
}

// ===== export =====
function wireExport(){
  const btn = document.getElementById("exportPdf");
  if(!btn) return;
  btn.addEventListener("click", () => {
    renderTeamPrint();
    window.print();
  });
}

// ===== helper =====
function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

// ===== init =====
document.addEventListener("DOMContentLoaded", () => {
  wireCopyButtons();
  wireProofBlocks();
  wireTeam();
  wireExport();
});
