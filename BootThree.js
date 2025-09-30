import * as THREE from 'three'
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js'
import { CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import Stats from 'three/addons/libs/stats.module.js'
import TWEEN from 'three/addons/libs/tween.module.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'

const PI2 = Math.PI * 2  // 弧度的取值为0-2π

class BootThree {
  constructor(container, options = {}) {
    const defaultOptions = {
      camera: 'PerspectiveCamera', // 相机类型
      enableCSS2: false, // CSS2Renderer
      enableCSS3: false, // CSS3Renderer
      enableTween: false, // 启用tween
      enableComposer: false, // 启用Composer
      sortObjects: true, // 定义渲染器是否应对对象进行排序
      autoResize: true
    }
    this.options = { ...defaultOptions, ...options }
    this.container = container || document.body
    this.scene = undefined
    this.camera = undefined
    this.renderer = undefined
    this.css2Renderer = undefined
    this.css3Renderer = undefined
    this.composer = undefined
    this.renderPass = undefined

    this.light = undefined

    this.controls = undefined
    this.stats = undefined

    this.onWindowResize = this.onWindowResize.bind(this)
    this.update = this.update.bind(this)
  }

  // 初始化，三大件必须
  init({ scene = {}, camera = {}, renderer = {} } = {}) {
    this.initScene(scene)
    this.initCamera(camera)
    this.initRenderer(renderer)
    this.options.enableCSS2 && this.initCSS2Renderer()
    this.options.enableCSS3 && this.initCSS3Renderer()
    this.options.enableComposer && this.initComposer()

    this.options.autoResize && window.addEventListener('resize', this.onWindowResize, false)
  }

  // 更新渲染
  update() {
    requestAnimationFrame(this.update)
    if (this.options.enableComposer) {
      this.composer.render()
    } else {
      this.renderer.render(this.scene, this.camera)
    }
    if (this.options.enableCSS2) {
      this.css2Renderer.render(this.scene, this.camera)
    }
    if (this.options.enableCSS3) {
      this.css3Renderer.render(this.scene, this.camera)
    }

    this.controls && this.controls.enabled && this.controls.update()
    this.stats && this.stats.update()
    this.options.enableTween && TWEEN.update()
  }

  // 场景
  initScene(parameters = {}) {
    this.scene = new THREE.Scene()
    Object.keys(parameters).forEach(name => {
      this.scene[name] = parameters[name]
    })
  }

  // 相机
  initCamera(parameters = {}) {
    const _parameters = { fov: 50, near: 1, far: 10000, ...parameters }
    switch (this.options.camera) {
      case 'PerspectiveCamera':
        this.camera = new THREE.PerspectiveCamera(_parameters.fov, this.container.clientWidth / this.container.clientHeight, _parameters.near, _parameters.far)
        if (_parameters.position) {
          this.camera.position.copy(_parameters.position)
        } else {
          this.camera.position.set(100, 100, 100)
        }
        break
      case 'OrthographicCamera':
        this.camera = new THREE.OrthographicCamera(this.container.clientWidth / -2, this.container.clientWidth / 2, this.container.clientHeight / 2, this.container.clientHeight / -2, 1, 10000)
        if (_parameters.position) {
          this.camera.position.copy(_parameters.position)
        } else {
          this.camera.position.set(0, 0, 1)
        }
        break
    }
    this.camera.lookAt(new THREE.Vector3(0, 0, 0))
  }

  // 着色器
  initRenderer(parameters = {}) {
    const _parameters = { antialias: true, ...parameters }
    this.renderer = new THREE.WebGLRenderer(_parameters)
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight)
    this.renderer.setPixelRatio(window.devicePixelRatio)
    this.renderer.sortObjects = this.options.sortObjects
    if (!_parameters.canvas) this.container.appendChild(this.renderer.domElement)
  }

  // CSS2着色器
  initCSS2Renderer() {
    this.css2Renderer = new CSS2DRenderer()
    this.css2Renderer.setSize(this.container.clientWidth, this.container.clientHeight)
    this.css2Renderer.domElement.style.position = 'absolute'
    this.css2Renderer.domElement.style.top = 0
    this.css2Renderer.domElement.style.pointerEvents = 'none'
    this.container.appendChild(this.css2Renderer.domElement)
  }

  // CSS3着色器
  initCSS3Renderer() {
    this.css3Renderer = new CSS3DRenderer()
    this.css3Renderer.setSize(this.container.clientWidth, this.container.clientHeight)
    this.css3Renderer.domElement.style.position = 'absolute'
    this.css3Renderer.domElement.style.top = 0
    this.css3Renderer.domElement.style.pointerEvents = 'none'
    this.container.appendChild(this.css3Renderer.domElement)
  }

  // 后处理
  initComposer() {
    this.composer = new EffectComposer(this.renderer)
    this.renderPass = new RenderPass(this.scene, this.camera)
    this.composer.addPass(this.renderPass)
  }

  // 灯光
  initLight(parameters = {}) {
    const _parameters = { color: 0xffffff, intensity: 1, ...parameters }
    this.light = new THREE.DirectionalLight(_parameters.color, _parameters.intensity)
    _parameters.position ? this.light.position.copy(_parameters.position) : this.light.position.set(1, 1, 1)
    this.scene.add(this.light)
  }

  // 控制器
  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
  }

  // 监视器
  initStats() {
    this.stats = new Stats()
    this.container.appendChild(this.stats.dom)
  }

  // 辅助网格
  initGridHelper(size = 30, divisions = 30) {
    const grid = new THREE.GridHelper(size, divisions, 0x444444, 0x888888)
    this.scene.add(grid)
  }

  // 辅助轴
  initAxesHelper(size = 5) {
    const axesHelper = new THREE.AxesHelper(size)
    this.scene.add(axesHelper)
  }

  // 窗口自适应
  onWindowResize() {
    const w = this.container.clientWidth
    const h = this.container.clientHeight

    if (this.options.camera === 'PerspectiveCamera') {
      this.camera.aspect = w / h
    } else if (this.options.camera === 'OrthographicCamera') {
      const aspect = w / h
      const frustumHeight = this.camera.top - this.camera.bottom
      this.camera.left = -frustumHeight * aspect / 2
      this.camera.right = frustumHeight * aspect / 2
    }
    this.camera.updateProjectionMatrix()

    this.renderer.setSize(w, h)
    this.options.enableCSS2 && this.css2Renderer.setSize(w, h)
    this.options.enableCSS3 && this.css3Renderer.setSize(w, h)
    this.options.enableComposer && this.composer.setSize(w, h)
  }

  // 经纬度坐标转成3D球面坐标
  lglt2xyz(radius, lng, lat) {
    const theta = (90 + lng) * (Math.PI / 180)
    const phi = (90 - lat) * (Math.PI / 180)
    return new THREE.Vector3().setFromSpherical(new THREE.Spherical(radius, phi, theta))
  }

  // 3d球面取随机点
  radomPointOnShpere(radius, a = PI2 * Math.random(), b = PI2 * Math.random()) {
    const x = radius * Math.sin(a) * Math.cos(b)
    const y = radius * Math.sin(a) * Math.sin(b)
    const z = radius * Math.cos(a)
    return new THREE.Vector3(x, y, z)
  }

  // 查看geometry占用内存，使用方法：this.formatBytes(this.getGeometryByteLength(geometry))
  getGeometryByteLength(geometry) {
    let total = 0
    if (geometry.index) total += geometry.index.array.byteLength
    for (const name in geometry.attributes) {
      total += geometry.attributes[name].array.byteLength
    }
    return total
  }

  // 格式化字节
  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 bytes'

    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['bytes', 'KB', 'MB']

    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }
}

export default BootThree
