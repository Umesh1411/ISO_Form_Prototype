<template>
  <div class="app-container">
    <Header />
    <UserBanner />
    <main class="main-content">
      <router-view />
    </main>
    <Footer />
  </div>
</template>

<script setup>
import Header from './components/Header.vue';
import UserBanner from './components/UserBanner.vue';
import Footer from './components/Footer.vue';
</script>
