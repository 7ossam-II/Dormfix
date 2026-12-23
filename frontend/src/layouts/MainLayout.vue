<script setup>
import { useRouter } from 'vue-router';
import { ArrowDown } from '@element-plus/icons-vue';
import { session, isAdmin, clearSession } from '../stores/session';

const router = useRouter();

function logout() {
  clearSession();
  router.push('/login');
}
</script>

<template>
  <el-container class="layout">
    <el-header class="header" height="56px">
      <div class="brand">DormFix</div>
      <el-menu class="menu" mode="horizontal" router :default-active="$route.path" :ellipsis="false">
        <el-menu-item index="/requests">My requests</el-menu-item>
        <el-menu-item index="/requests/new">New request</el-menu-item>
        <el-menu-item v-if="isAdmin" index="/admin/dashboard">Dashboard</el-menu-item>
        <el-menu-item v-if="isAdmin" index="/admin/rooms">Rooms &amp; Categories</el-menu-item>
        <el-menu-item v-if="isAdmin" index="/admin/users">Users</el-menu-item>
      </el-menu>
      <el-dropdown trigger="click" @command="logout">
        <span class="user">{{ session.user?.name }} <el-icon><arrow-down /></el-icon></span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item disabled>{{ session.user?.email }}</el-dropdown-item>
            <el-dropdown-item command="logout" divided>Log out</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </el-header>
    <el-main class="main">
      <!-- The key makes Edit and New request separate pages, so the form always starts fresh. -->
      <router-view :key="$route.path" />
    </el-main>
  </el-container>
</template>

<style scoped>
.layout {
  min-height: 100vh;
}
.header {
  display: flex;
  align-items: center;
  gap: 16px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
}
.brand {
  font-size: 20px;
  font-weight: 700;
  color: #409eff;
  white-space: nowrap;
}
.menu {
  flex: 1;
  border-bottom: none;
}
.user {
  cursor: pointer;
  color: #303133;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.main {
  padding: 16px;
}
</style>