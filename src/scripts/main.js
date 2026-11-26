// Legacy script ported 1:1 from js/index.js (CLB-2). Later tickets replace it piece by piece
// (CLB-8/14/15/17), so it is excluded from type checking until then.
// @ts-nocheck
import ScrollReveal from "scrollreveal";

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

// Scroll Animation
const sr = ScrollReveal({
  origin: "bottom",
  disntace: "60px",
  duration: 1000,
  delay: 100,
  easing: "ease-in-out",
});

// Hero Section
sr.reveal(".hero__slogan");
sr.reveal(".hero__title", { delay: 400 });
sr.reveal(".hero__description", { delay: 500 });
sr.reveal(".hero__button", { delay: 600 });

// About Section
sr.reveal(".about__imgs");
sr.reveal(".about__content", { delay: 400 });
sr.reveal(".about__reasons", { delay: 500 });
sr.reveal(".about__services-diversity", { delay: 500 });

// Services Section
sr.reveal(".services");

// FAQ Section
sr.reveal(".FAQ__header");

// FAQ Questions Reveal: one after another, however many questions there are
const delayIncrement = 100;

document.querySelectorAll(".accordion__item").forEach((question, index) => {
  sr.reveal(question, { delay: 400 + (index + 1) * delayIncrement });
});

// Contact Page
sr.reveal(".contact__headline");
sr.reveal(".contact__content", { delay: 400 });
