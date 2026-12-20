<script setup>
import { ref, onMounted } from 'vue'
import { getProducts, addProduct, deleteProduct } from '@/api'
import { CATEGORY } from '@/shared/constant'

const products = ref([])
const error = ref('')
const busy = ref(false)
const emptyForm = () => ({
  title: '', price: 1, type: 'coat', url: '', desc: '', size: 'S', quantity: 1
})
const form = ref(emptyForm())

async function refresh(action) {
  busy.value = true
  error.value = ''
  try {
    if (action) await action()
    const { data } = await getProducts()
    if (!Array.isArray(data)) throw new Error()
    products.value = data.toReversed()
  } catch (err) {
    error.value = err.response?.data?.error || 'Не удалось обновить каталог. Проверьте локальный сервер.'
  } finally {
    busy.value = false
  }
}

function createProduct() {
  const { size, quantity, ...product } = form.value
  refresh(async () => {
    await addProduct({ ...product, sizes: [{ seze: size, quantity }] })
    form.value = emptyForm()
  })
}

function removeProduct(product) {
  if (window.confirm('Удалить «' + product.title + '»?')) {
    refresh(() => deleteProduct(product.id))
  }
}

onMounted(() => refresh())
</script>

<template>
  <div class="admin section">
    <h1>Каталог товаров</h1>
    <form @submit.prevent="createProduct">
      <input v-model.trim="form.title" placeholder="Название" required />
      <label>Цена ($) <input v-model.number="form.price" type="number" min="0" step="0.01" required /></label>
      <select v-model="form.type" aria-label="Категория">
        <option v-for="item in CATEGORY.slice(1)" :key="item.type" :value="item.type">{{ item.title }}</option>
      </select>
      <label>Файл в public/img/products/{{ form.type }}/
        <input v-model.trim="form.url" placeholder="Фото.webp" required />
      </label>
      <input v-model="form.desc" placeholder="Описание" />
      <label>Размер <input v-model.trim="form.size" required /></label>
      <label>Количество <input v-model.number="form.quantity" type="number" min="1" required /></label>
      <button :disabled="busy" type="submit">Добавить товар</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <ul>
      <li v-for="p in products" :key="p.id">
        {{ p.title }} — {{ p.price }} $
        <button :disabled="busy" @click="removeProduct(p)">Удалить</button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.admin { max-width: 660px; margin: auto; }
form { display: grid; gap: 12px; margin: 24px 0; }
input, select, button { border: 1px solid #aaa; padding: 8px; }
button { background: #467676; color: white; cursor: pointer; }
li { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; }
</style>
