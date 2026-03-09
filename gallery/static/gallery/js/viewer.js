import * as THREE from 'three';
// Подключаем "грузчика" для формата GLB
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// 2. Экспортируем главную функцию
// Она принимает ID HTML-элемента, в который нужно вставить 3D
export function loadModel(containerId, modelUrl) {
    const container = document.getElementById(containerId);
    if (!container) return;
    let loadedModel = null; // Создайте переменную
    // 1. Стандартная настройка сцены (как в прошлый раз)
    const scene = new THREE.Scene();
    
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x000000, 0);

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.6;

    scene.background = null;

    // Очищаем контейнер от текста "Wait..." и вставляем Canvas
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'loader-overlay';
    loaderDiv.innerHTML = `
        <div style="color: #666; font-size: 0.9rem;">Loading...</div>
        <div class="progress-bar">
            <div class="progress-fill"></div>
        </div>
    `;
    const progressFill = loaderDiv.querySelector('.progress-fill');



    container.appendChild(loaderDiv);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    controls.minDistance = 0.1;
    controls.maxDistance = 50;

    // 2. Свет (ВАЖНО! Без него модель будет черной)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
// Создаем нейтральную "комнату"
    const roomEnvironment = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnvironment).texture;
        

    // 3. Загрузка Модели
    
    const loader = new GLTFLoader();
    loader.load(
    modelUrl,
    // A. ON LOAD (Успех)
    (gltf) => {
        const model = gltf.scene;
        console.log(model);
        loadedModel = model;
        scene.add(model);
        fitCameraToObject(camera, model, controls);
        //camera.position.set(0, 2, 5);
        //camera.lookAt(0, 1, 0);
        
        // Скрываем лоадер
        loaderDiv.style.opacity = '0';
        setTimeout(() => {
            loaderDiv.remove(); // Удаляем из DOM через 0.3 сек
        }, 300);
},
    // B. ON PROGRESS (Прогресс)
    (xhr) => {
        // xhr.total - общий вес файла в байтах
        // xhr.loaded - сколько скачалось
        if (xhr.total > 0) {
            const percent = (xhr.loaded / xhr.total) * 100;
            progressFill.style.width = percent + '%';
        }
},
    // C. ON ERROR (Ошибка)
    (error) => {
        console.error('Ошибка загрузки:', error);
        loaderDiv.innerHTML = `<div class="error-msg">Ошибка загрузки<br>
        <small>Проверьте файл</small></div>`;
    } );
    
    
    
    

    
        // 4. Анимация (Loop)
    function animate() {
        requestAnimationFrame(animate);

        controls.update();

        if (loadedModel) {
        loadedModel.rotation.y += 0.005; // Медленное вращение
}
        renderer.render(scene, camera);
        // Можно добавить медленное вращение всей сцены или только модели
        // scene.rotation.y += 0.005;
} animate();
    // Resize handler (как в прошлый раз)
    window.addEventListener('resize', () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
}); }

function fitCameraToObject(camera, object, controls) {
    const box = new THREE.Box3().setFromObject(object);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    // Сдвигаем модель в центр
    object.position.x = -center.x;
    object.position.y = -center.y;
    object.position.z = -center.z;
// Ставим камеру
    const fov = camera.fov * (Math.PI / 180);
    let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.5;
    camera.position.set(cameraZ, cameraZ * 0.5, cameraZ);
    camera.lookAt(0, 0, 0);
    // ВАЖНО: Обновляем цель контроллера, чтобы вращение было вокруг центра модели
    controls.target.set(0, 0, 0);
    controls.update();
}