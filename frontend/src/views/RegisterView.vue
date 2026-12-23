<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import client from '../api/client';
import { setSession } from '../stores/session';

const router = useRouter();
const formRef = ref();
const loading = ref(false);
const form = reactive({ name: '', email: '', password: '', confirm: '' });

const rules = {
  name: [
    { required: true, message: 'Name is required', trigger: 'blur' },
    { max: 50, message: 'Name must be at most 50 characters', trigger: 'blur' },
  ],
  email: [
    { required: true, message: 'Email is required', trigger: 'blur' },
    { type: 'email', message: 'Enter a valid email address', trigger: 'blur' },
  ],
  password: [
    { required: true, message: 'Password is required', trigger: 'blur' },
    { min: 6, message: 'Password must be at least 6 characters', trigger: 'blur' },
  ],
  confirm: [
    { required: true, message: 'Please repeat the password', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== form.password) callback(new Error('The two passwords do not match'));
        else callback();
      },
      trigger: 'blur',
    },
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
    // The server always creates students; only an admin can promote someone later.
    const res = await client.post('/auth/register', {
      name: form.name,
      email: form.email,
      password: form.password,
    });
    setSession(res.data.token, res.data.user);
    ElMessage.success('Account created, welcome to DormFix');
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
      <template #header><span class="auth-title">Create your DormFix account</span></template>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submit">
        <el-form-item label="Full name" prop="name">
          <el-input v-model="form.name" placeholder="Amina Yusuf" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="Email" prop="email">
          <el-input v-model="form.email" placeholder="you@dormfix.com" autocomplete="email" />
        </el-form-item>
        <el-form-item label="Password" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="At least 6 characters" autocomplete="new-password" />
        </el-form-item>
        <el-form-item label="Repeat password" prop="confirm">
          <el-input v-model="form.confirm" type="password" show-password placeholder="Same password again" autocomplete="new-password" />
        </el-form-item>
        <el-button type="primary" class="wide" native-type="submit" :loading="loading">Register</el-button>
      </el-form>
      <p class="switch">Already registered? <router-link to="/login">Log in</router-link></p>
    </el-card>
  </div>
</template>

<style scoped>
.auth-wrap {
  display: flex;
  justify-content: center;
  padding-top: 40px;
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
</style>