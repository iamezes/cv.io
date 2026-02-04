const themeToggle = document.getElementById("theme-toggle");
const html = document.documentElement;

themeToggle.addEventListener("click", () => {
    if (html.getAttribute("data-theme") === "light") {
        html.setAttribute("data-theme", "dark");


    } else {
        html.setAttribute("data-theme", "light");
        themeToggle.textContent = "🌙 Mode sombre";
    }
});

const savedTheme = localStorage.getItem("theme");
if (savedTheme) {
    html.setAttribute("data-theme", savedTheme);
    themeToggle.textContent = savedTheme === "dark" ? "☀️ Mode clair" : "🌙 Mode sombre";
}

themeToggle.addEventListener("click", () => {
    const currentTheme = html.getAttribute("data-theme");
    localStorage.setItem("theme", currentTheme);
});


const inputComp = document.getElementById("input-competence");
const btnAjouter = document.getElementById("btn-ajouter");
const listeComp = document.getElementById("liste-competences");
const compteur = document.getElementById("compteur-competences");

function majCompteur() {
    compteur.textContent = `Nombre de compétences : ${listeComp.children.length}`;
}

function ajouterCompetence() {
    const texte = inputComp.value.trim();
    if (!texte) return;

    const li = document.createElement("li");
    li.innerHTML = texte + ' <button class="btn-delete">×</button>';

    li.querySelector(".btn-delete").addEventListener("click", () => {
        li.remove();
        majCompteur();
    });

    listeComp.appendChild(li);
    inputComp.value = "";
    majCompteur();
}

btnAjouter.addEventListener("click", ajouterCompetence);
inputComp.addEventListener("keypress", e => {
    if (e.key === "Enter") ajouterCompetence();
});

document.querySelectorAll(".btn-delete").forEach(btn => {
    btn.addEventListener("click", () => {
        btn.parentElement.remove();
        majCompteur();
    });
});

document.getElementById("btn-message").addEventListener("click", () => {
    document.getElementById("message-affiche").style.display = "block";
    document.getElementById("btn-message").style.display = "none";
});

majCompteur();