// JavaScript for sticky navbar
window.addEventListener("scroll", function () {
  const headerTag = this.document.querySelector("header");
  headerTag.classList.toggle("sticky", this.window.scrollY > 60);
});

// Navigation Sidebar Menu
const menu = document.querySelector(".nav__links");
const showMenu = document.querySelector(".show-menu");
const closeMenu = document.querySelector(".close-menu");

showMenu.addEventListener("click", () => {
  menu.classList.add("active");
});

closeMenu.addEventListener("click", () => {
  menu.classList.remove("active");
});

const navLinks = document.querySelectorAll(".nav__link");

function removeActiveClass() {
  navLinks.forEach((link) => {
    link.classList.remove("nav__link--active");
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    removeActiveClass();
    e.target.classList.add("nav__link--active");
  });
});
