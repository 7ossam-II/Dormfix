<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import client from '../api/client';
import { setSession } from '../stores/session';

const router = useRouter();
const formRef = ref();
const loading = ref(false);
const form = reactive({ email: '', password: '' });

// Same checks the server does, so mistakes are caught before a request is sent.
const rules = {
  email: [
    { required: true, message: 'Email is required', trigger: 'blur' },
    { type: 'email', message: 'Enter a valid email address', trigger: 'blur' },
  ],
  password: [
    { required: true, message: 'Password is required', trigger: 'blur' },
    { min: 6, message: 'Password must be at least 6 characters', trigger: 'blur' },
  ],
};

async function submit() {
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  loading.value = true;
  try {
    const res = await client.post('/auth/login', form);
    setSession(res.data.token, res.data.user);
    ElMessage.success(`Welcome back, ${res.data.user.name}`);
    router.push('/requests');
  } catch {
    // The API client already showed the server message as a toast.
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="auth-wrap">
    <el-card class="auth-card">
      <template #header><span class="auth-title">Log in to DormFix</span></template>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submit">
        <el-form-item label="Email" prop="email">
          <el-input v-model="form.email" placeholder="you@dormfix.com" autocomplete="email" />
        </el-form-item>
        <el-form-item label="Password" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="Your password" autocomplete="current-password" />
        </el-form-item>
        <el-button type="primary" class="wide" native-type="submit" :loading="loading">Log in</el-button>
      </el-form>
      <p class="switch">No account yet? <router-link to="/register">Register</router-link></p>
      <el-divider />
      <p class="hint">Demo accounts: admin@dormfix.com / Admin@123 · amina@dormfix.com / Student@123</p>
    </el-card>
  </div>
</template>

<style scoped>
.auth-wrap {
  display: flex;
  justify-content: center;
  padding-top: 60px;
}
.auth-card {
  width: 420px;
}
.auth-title {
  font-size: 18px;
  font-weight: 600;
}
.wide {
  width: 100%;
}
.switch {
  margin: 12px 0 0;
  text-align: center;
}
.hint {
  margin: 0;
  font-size: 12px;
  color: #909399;
  text-align: center;
}
</style>