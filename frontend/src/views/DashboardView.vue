<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import * as echarts from 'echarts';
import client from '../api/client';

const stats = ref(null);
const pieEl = ref();
const barEl = ref();
let pieChart = null;
let barChart = null;

const STATUS_LABELS = {
  pending: 'Pending',
  in_progress: 'In progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

// Same colours as the status tags in the tables, so chart and tables agree.
const STATUS_COLORS = {
  pending: '#e6a23c',
  in_progress: '#409eff',
  resolved: '#67c23a',
  rejected: '#f56c6c',
};

function count(status) {
  return stats.value?.byStatus.find((s) => s.name === status)?.value || 0;
}
const pending = computed(() => count('pending'));
const inProgress = computed(() => count('in_progress'));

function renderCharts() {
  if (!stats.value) return;
  pieChart = echarts.init(pieEl.value);
  pieChart.setOption({
    title: { text: 'Requests by status', left: 'center', textStyle: { fontSize: 14 } },
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0 },
    series: [
      {
        type: 'pie',
        radius: '58%',
        center: ['50%', '48%'],
        data: stats.value.byStatus.map((s) => ({
          name: STATUS_LABELS[s.name] || s.name,
          value: s.value,
          itemStyle: { color: STATUS_COLORS[s.name] || '#909399' },
        })),
        label: { position: 'inside', formatter: '{c}', color: '#fff', fontSize: 12 },
      },
    ],
  });

  barChart = echarts.init(barEl.value);
  barChart.setOption({
    title: { text: 'Requests by category', left: 'center', textStyle: { fontSize: 14 } },
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 16, top: 40, bottom: 60 },
    xAxis: { type: 'category', data: stats.value.byCategory.map((c) => c.name), axisLabel: { rotate: 30 } },
    yAxis: { type: 'value', minInterval: 1 },
    series: [{ type: 'bar', data: stats.value.byCategory.map((c) => c.value), itemStyle: { color: '#409eff' }, barMaxWidth: 48 }],
  });
}

function resize() {
  pieChart?.resize();
  barChart?.resize();
}

onMounted(async () => {
  try {
    const res = await client.get('/stats');
    stats.value = res.data;
    renderCharts();
    window.addEventListener('resize', resize);
  } catch {
    // toast already shown by the API client
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize);
  pieChart?.dispose();
  barChart?.dispose();
});
</script>

<template>
  <div class="page">
    <h2 class="page-title">Dashboard</h2>
    <el-row :gutter="16">
      <el-col :span="6">
        <el-card class="stat"><div class="num">{{ stats?.totalRequests ?? '—' }}</div><div class="lbl">Total requests</div></el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat"><div class="num">{{ stats?.totalStudents ?? '—' }}</div><div class="lbl">Students</div></el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat"><div class="num">{{ pending }}</div><div class="lbl">Pending</div></el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat"><div class="num">{{ inProgress }}</div><div class="lbl">In progress</div></el-card>
      </el-col>
    </el-row>
    <el-row :gutter="16" class="charts">
      <el-col :span="12"><el-card><div ref="pieEl" class="chart"></div></el-card></el-col>
      <el-col :span="12"><el-card><div ref="barEl" class="chart"></div></el-card></el-col>
    </el-row>
  </div>
</template>

<style scoped>
.stat {
  text-align: center;
}
.num {
  font-size: 28px;
  font-weight: 700;
  color: #409eff;
}
.lbl {
  margin-top: 4px;
  color: #909399;
  font-size: 13px;
}
.charts {
  margin-top: 16px;
}
.chart {
  height: 320px;
}
</style>