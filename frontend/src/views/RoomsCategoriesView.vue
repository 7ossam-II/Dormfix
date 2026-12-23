<script setup>
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import client from '../api/client';

const buildings = ref([]);
const rooms = ref([]);
const categories = ref([]);
const selectedBuilding = ref(null);
const newBuilding = ref('');
const newRoom = ref('');
const newCategory = ref('');
const renameTarget = ref(null);
const renameVisible = ref(false);
const renameName = ref('');

const selectedName = computed(
  () => buildings.value.find((b) => b.id === selectedBuilding.value)?.name || '—'
);

async function loadBuildings() {
  const res = await client.get('/buildings');
  buildings.value = res.data;
  if (!buildings.value.some((b) => b.id === selectedBuilding.value)) {
    selectedBuilding.value = buildings.value[0]?.id ?? null;
  }
}

async function loadRooms() {
  if (!selectedBuilding.value) {
    rooms.value = [];
    return;
  }
  const res = await client.get('/rooms', { params: { building_id: selectedBuilding.value } });
  rooms.value = res.data;
}

async function loadCategories() {
  const res = await client.get('/categories');
  categories.value = res.data;
}

function selectBuilding(id) {
  selectedBuilding.value = id;
  loadRooms();
}

async function addBuilding() {
  if (!newBuilding.value.trim()) return ElMessage.warning('Building name is required');
  try {
    await client.post('/buildings', { name: newBuilding.value });
    newBuilding.value = '';
    ElMessage.success('Building added');
    loadBuildings();
  } catch {}
}

function openRename(building) {
  renameTarget.value = building;
  renameName.value = building.name;
  renameVisible.value = true;
}

async function saveRename() {
  try {
    await client.put(`/buildings/${renameTarget.value.id}`, { name: renameName.value });
    renameVisible.value = false;
    ElMessage.success('Building renamed');
    loadBuildings();
  } catch {}
}

async function deleteBuilding(building) {
  try {
    await ElMessageBox.confirm(`Delete ${building.name}?`, 'Are you sure?', {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Keep',
    });
  } catch {
    return;
  }
  try {
    await client.delete(`/buildings/${building.id}`);
    ElMessage.success('Building deleted');
    await loadBuildings();
    loadRooms();
  } catch {}
}

async function addRoom() {
  if (!newRoom.value.trim()) return ElMessage.warning('Room number is required');
  try {
    await client.post('/rooms', { building_id: selectedBuilding.value, room_number: newRoom.value });
    newRoom.value = '';
    ElMessage.success('Room added');
    loadRooms();
    loadBuildings();
  } catch {}
}

async function editRoom(room) {
  let number;
  try {
    const { value } = await ElMessageBox.prompt('Room number', 'Edit room', {
      inputValue: room.room_number,
      confirmButtonText: 'Save',
      cancelButtonText: 'Cancel',
    });
    number = value;
  } catch {
    return;
  }
  try {
    await client.put(`/rooms/${room.id}`, { building_id: room.building_id, room_number: number });
    ElMessage.success('Room updated');
    loadRooms();
  } catch {}
}

async function deleteRoom(room) {
  try {
    await ElMessageBox.confirm(`Delete room ${room.room_number}?`, 'Are you sure?', {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Keep',
    });
  } catch {
    return;
  }
  try {
    await client.delete(`/rooms/${room.id}`);
    ElMessage.success('Room deleted');
    loadRooms();
    loadBuildings();
  } catch {}
}

async function addCategory() {
  if (!newCategory.value.trim()) return ElMessage.warning('Category name is required');
  try {
    await client.post('/categories', { name: newCategory.value });
    newCategory.value = '';
    ElMessage.success('Category added');
    loadCategories();
  } catch {}
}

async function deleteCategory(category) {
  try {
    await ElMessageBox.confirm(`Delete category ${category.name}?`, 'Are you sure?', {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Keep',
    });
  } catch {
    return;
  }
  try {
    await client.delete(`/categories/${category.id}`);
    ElMessage.success('Category deleted');
    loadCategories();
  } catch {}
}

onMounted(async () => {
  await loadBuildings();
  await Promise.all([loadRooms(), loadCategories()]);
});
</script>

<template>
  <div class="page">
    <h2 class="page-title">Rooms &amp; Categories</h2>
    <el-row :gutter="16">
      <el-col :span="12">
        <el-card class="card">
          <template #header>Buildings</template>
          <div class="add-row">
            <el-input v-model="newBuilding" placeholder="New building name" @keyup.enter="addBuilding" />
            <el-button type="primary" @click="addBuilding">Add</el-button>
          </div>
          <el-table :data="buildings" size="small">
            <el-table-column prop="name" label="Name" />
            <el-table-column prop="room_count" label="Rooms" width="70" />
            <el-table-column label="Actions" width="180">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="selectBuilding(row.id)">Rooms</el-button>
                <el-button link type="primary" size="small" @click="openRename(row)">Rename</el-button>
                <el-button link type="danger" size="small" @click="deleteBuilding(row)">Delete</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <el-card class="card">
          <template #header>Rooms in {{ selectedName }}</template>
          <div class="add-row">
            <el-input v-model="newRoom" placeholder="New room number" :disabled="!selectedBuilding" @keyup.enter="addRoom" />
            <el-button type="primary" :disabled="!selectedBuilding" @click="addRoom">Add</el-button>
          </div>
          <el-table :data="rooms" size="small">
            <el-table-column prop="room_number" label="Room number" />
            <el-table-column label="Actions" width="120">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="editRoom(row)">Edit</el-button>
                <el-button link type="danger" size="small" @click="deleteRoom(row)">Delete</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card class="card">
          <template #header>Categories</template>
          <div class="add-row">
            <el-input v-model="newCategory" placeholder="New category name" @keyup.enter="addCategory" />
            <el-button type="primary" @click="addCategory">Add</el-button>
          </div>
          <el-table :data="categories" size="small">
            <el-table-column prop="name" label="Name" />
            <el-table-column label="Actions" width="90">
              <template #default="{ row }">
                <el-button link type="danger" size="small" @click="deleteCategory(row)">Delete</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="renameVisible" title="Rename building" width="360px">
      <el-input v-model="renameName" placeholder="Building name" />
      <template #footer>
        <el-button @click="renameVisible = false">Cancel</el-button>
        <el-button type="primary" @click="saveRename">Save</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.add-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
</style>