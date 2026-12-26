<template>
  <view class="page">
    <!-- 扫码卡片 -->
    <view class="scan-card">
      <view class="scan-frame" @click="scanCode">
        <view class="corner corner-tl"></view>
        <view class="corner corner-tr"></view>
        <view class="corner corner-bl"></view>
        <view class="corner corner-br"></view>
        <view class="scan-center">
          <image class="scan-qr-icon" src="/static/icon/saoma.png" mode="aspectFit"></image>
          <view class="scan-main-title">将商品条码对准框内</view>
          <view class="scan-sub-title">支持一维码 / 二维码 · 点击框内可演示</view>
        </view>
      </view>
      <view class="scan-mock-btn" @click="scanCode">点击扫描</view>
    </view>

    <!-- 手动输入条码 -->
    <view class="input-row">
      <input
        class="code-input"
        v-model="inputCode"
        placeholder="输入条码后回车"
        confirm-type="done"
        @confirm="recognizeCode"
      />
      <view class="recognize-btn" @click="recognizeCode">识别</view>
    </view>

    <!-- 商品清单 -->
    <view class="section">
      <view class="section-title">入库商品（{{ goodsList.length }}）</view>
      <view v-if="goodsList.length > 0" class="goods-list">
        <view class="goods-item" v-for="(item, index) in goodsList" :key="index">
          <image v-if="item.logo" class="goods-logo" :src="getImageUrl(item.logo)" mode="aspectFill"></image>
          <view v-else class="goods-logo goods-logo-empty">暂无图</view>
          <view class="goods-info">
            <view class="goods-name">{{ item.goodsName }}</view>
            <view class="goods-meta">条码：{{ item.barcode }}</view>
            <view v-if="item.skuNo" class="goods-meta">规格：{{ item.skuNo }}</view>
          </view>
          <view class="goods-num">
            <view class="num-btn" @click="changeNum(index, -1)">-</view>
            <input class="num-input" type="number" v-model="item.num" />
            <view class="num-btn" @click="changeNum(index, 1)">+</view>
          </view>
          <view class="goods-del" @click="removeItem(index)">删除</view>
        </view>
      </view>
      <view v-else class="empty">暂无商品，请扫码添加</view>
    </view>

    <!-- 备注 -->
    <view class="section">
      <view class="section-title">备注</view>
      <textarea class="remark" v-model="remark" placeholder="请输入入库备注（选填）" maxlength="200" />
    </view>

    <!-- 提交 -->
    <view class="submit-wrap">
      <view class="submit-btn" :class="{ disabled: goodsList.length === 0 || submitting }" @click="submit">
        {{ submitting ? '提交中...' : '提交入库申请' }}
      </view>
    </view>

    <!-- 规格选择弹窗 -->
    <view v-if="skuModalVisible" class="modal-mask" @click="skuModalVisible = false">
      <view class="modal-panel" @click.stop>
        <view class="modal-header">
          <text class="modal-title">选择规格</text>
          <text class="modal-close" @click="skuModalVisible = false">×</text>
        </view>
        <view class="modal-goods">{{ pendingGoods.goodsName || '' }}</view>
        <scroll-view class="sku-list" scroll-y>
          <view
            class="sku-item"
            v-for="sku in pendingSkus"
            :key="sku.id"
            @click="selectSku(sku)"
          >
            <view class="sku-text">{{ sku.specText || sku.skuNo }}</view>
            <view class="sku-no">{{ sku.skuNo }}</view>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
  import { findGoodsByCode, submitStockIn } from '@/api/merchant/stockIn'

  export default {
    data() {
      return {
        imagePath: '',
        inputCode: '',
        goodsList: [],
        remark: '',
        submitting: false,
        skuModalVisible: false,
        pendingGoods: {},
        pendingCode: '',
        pendingSkus: []
      }
    },

    methods: {
      // 扫码
      scanCode() {
        uni.scanCode({
          success: (res) => {
            this.handleBarcode(res.result)
          }
        })
      },

      // 手动输入条码识别
      recognizeCode() {
        const code = (this.inputCode || '').trim()
        if (!code) {
          uni.showToast({ title: '请输入条码', icon: 'none' })
          return
        }
        this.handleBarcode(code)
      },

      // 根据条码查询并加入清单
      handleBarcode(code) {
        if (!code) return
        findGoodsByCode(code).then(response => {
          const goods = response.data.goods
          this.imagePath = response.data.imagePath || ''
          const skuId = goods.skuId || 0
          // 同一商品+规格重复扫码则累加数量
          const exist = this.goodsList.find(item => item.goodsId === goods.goodsId && item.skuId === skuId)
          if (exist) {
            exist.num = Number(exist.num || 0) + 1
            uni.showToast({ title: '已累加数量', icon: 'none' })
            return
          }
          // 多规格商品且扫到的是商品码，打开自定义规格弹窗（不受 showActionSheet 6 项限制）
          if (goods.isSingleSpec !== 'Y' && !skuId) {
            const skuList = goods.skuList || []
            if (skuList.length === 0) {
              uni.showToast({ title: '该商品暂无规格', icon: 'none' })
              return
            }
            this.pendingGoods = goods
            this.pendingCode = code
            this.pendingSkus = skuList
            this.skuModalVisible = true
            return
          }
          this.addItem(goods, skuId, goods.skuNo || '', code)
        }).catch(err => {
          uni.showToast({ title: (err && err.message) || '未找到对应商品', icon: 'none' })
        })
      },

      // 选择规格后加入清单
      selectSku(sku) {
        this.skuModalVisible = false
        this.addItem(this.pendingGoods, sku.id, sku.skuNo, this.pendingCode)
      },

      addItem(goods, skuId, skuNo, barcode) {
        this.goodsList.push({
          goodsId: goods.goodsId,
          goodsName: goods.goodsName,
          goodsNo: goods.goodsNo,
          logo: goods.logo,
          skuId: skuId,
          skuNo: skuNo,
          num: 1,
          barcode: barcode
        })
        this.inputCode = ''
        uni.showToast({ title: '已添加', icon: 'success' })
      },

      getImageUrl(logo) {
        if (!logo) return ''
        if (logo.startsWith('http://') || logo.startsWith('https://')) {
          return logo
        }
        return (this.imagePath || '') + logo
      },

      changeNum(index, delta) {
        const item = this.goodsList[index]
        let num = Number(item.num) + delta
        if (num < 1) num = 1
        item.num = num
      },

      removeItem(index) {
        this.goodsList.splice(index, 1)
      },

      submit() {
        if (this.goodsList.length === 0) {
          uni.showToast({ title: '请扫码添加商品', icon: 'none' })
          return
        }
        for (const item of this.goodsList) {
          if (!item.num || Number(item.num) <= 0) {
            uni.showToast({ title: '商品数量必须大于0', icon: 'none' })
            return
          }
        }
        this.submitting = true
        const param = {
          description: this.remark,
          goodsList: this.goodsList.map(item => ({
            goodsId: item.goodsId,
            skuId: item.skuId,
            num: Math.max(1, Math.round(Number(item.num))),
            barcode: item.barcode
          }))
        }
        submitStockIn(param).then(() => {
          this.submitting = false
          uni.showToast({ title: '提交成功，待审核', icon: 'success' })
          setTimeout(() => {
            uni.redirectTo({ url: '/merchantPages/stock/inList' })
          }, 1000)
        }).catch(err => {
          this.submitting = false
          uni.showToast({ title: (err && err.message) || '提交失败', icon: 'none' })
        })
      }
    }
  }
</script>

<style lang="scss" scoped>
  $primary: #00acac;
  $primary-dark: #009494;

  .page {
    min-height: 100vh;
    background: #f5f6f8;
    padding: 24rpx 24rpx 200rpx;
  }

  /* 扫码卡片 */
  .scan-card {
    background: #fff;
    border-radius: 16rpx;
    padding: 30rpx;
    box-shadow: 0 4rpx 20rpx rgba(0, 172, 172, 0.08);
  }

  .scan-frame {
    position: relative;
    height: 340rpx;
    background: #f0f7ff;
    border: 1rpx solid #d9e8f7;
    border-radius: 12rpx;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .corner {
    position: absolute;
    width: 48rpx;
    height: 48rpx;
    border-color: $primary;
    border-style: solid;
    border-width: 0;
  }
  .corner-tl { top: 20rpx; left: 20rpx; border-top-width: 5rpx; border-left-width: 5rpx; border-top-left-radius: 8rpx; }
  .corner-tr { top: 20rpx; right: 20rpx; border-top-width: 5rpx; border-right-width: 5rpx; border-top-right-radius: 8rpx; }
  .corner-bl { bottom: 20rpx; left: 20rpx; border-bottom-width: 5rpx; border-left-width: 5rpx; border-bottom-left-radius: 8rpx; }
  .corner-br { bottom: 20rpx; right: 20rpx; border-bottom-width: 5rpx; border-right-width: 5rpx; border-bottom-right-radius: 8rpx; }

  .scan-center {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .scan-qr-icon {
    width: 88rpx;
    height: 88rpx;
    margin-bottom: 24rpx;
  }

  .scan-main-title {
    font-size: 30rpx;
    font-weight: bold;
    color: #2c3e50;
  }

  .scan-sub-title {
    margin-top: 12rpx;
    font-size: 22rpx;
    color: #8fa8bd;
  }

  .scan-mock-btn {
    margin-top: 26rpx;
    height: 80rpx;
    line-height: 80rpx;
    text-align: center;
    border-radius: 12rpx;
    background: $primary;
    color: #fff;
    font-size: 30rpx;
    font-weight: 500;
    &:active { background: $primary-dark; }
  }

  /* 手动输入 */
  .input-row {
    display: flex;
    align-items: center;
    margin-top: 24rpx;
  }

  .code-input {
    flex: 1;
    height: 88rpx;
    padding: 0 24rpx;
    box-sizing: border-box;
    background: #fff;
    border: 1rpx solid #e2e8ef;
    border-radius: 12rpx;
    font-size: 28rpx;
    color: #333;
  }

  .recognize-btn {
    width: 160rpx;
    height: 88rpx;
    margin-left: 16rpx;
    line-height: 88rpx;
    text-align: center;
    border-radius: 12rpx;
    background: $primary;
    color: #fff;
    font-size: 28rpx;
    &:active { background: $primary-dark; }
  }

  .section {
    margin-top: 24rpx;
    padding: 24rpx 30rpx;
    background: #fff;
    border-radius: 16rpx;
  }

  .section-title {
    font-size: 30rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 20rpx;
  }

  .goods-item {
    display: flex;
    align-items: center;
    padding: 20rpx 0;
    border-bottom: 1rpx solid #f0f0f0;
  }

  .goods-logo {
    width: 100rpx;
    height: 100rpx;
    border-radius: 8rpx;
    flex-shrink: 0;
    background: #f5f5f5;
  }

  .goods-logo-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20rpx;
    color: #bbb;
  }

  .goods-info {
    flex: 1;
    margin-left: 20rpx;
    overflow: hidden;
  }

  .goods-name {
    font-size: 28rpx;
    color: #333;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .goods-meta {
    margin-top: 8rpx;
    font-size: 22rpx;
    color: #999;
  }

  .goods-num {
    display: flex;
    align-items: center;
    margin-left: 10rpx;
    flex-shrink: 0;
  }

  .num-btn {
    width: 48rpx;
    height: 48rpx;
    line-height: 44rpx;
    text-align: center;
    border: 1rpx solid #ddd;
    border-radius: 6rpx;
    font-size: 30rpx;
    color: #666;
  }

  .num-input {
    width: 64rpx;
    height: 48rpx;
    line-height: 48rpx;
    text-align: center;
    border: 1rpx solid #ddd;
    border-radius: 6rpx;
    font-size: 26rpx;
    color: #333;
  }

  .goods-del {
    margin-left: 16rpx;
    font-size: 24rpx;
    color: #f56c6c;
    flex-shrink: 0;
  }

  .empty {
    padding: 60rpx 0;
    text-align: center;
    font-size: 26rpx;
    color: #bbb;
  }

  .remark {
    width: 100%;
    height: 140rpx;
    padding: 16rpx;
    box-sizing: border-box;
    background: #f8f8f8;
    border-radius: 8rpx;
    font-size: 26rpx;
    color: #333;
  }

  .submit-wrap {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 32rpx;
    padding: 0 30rpx;
    background: transparent;
  }

  .submit-btn {
    height: 88rpx;
    line-height: 88rpx;
    text-align: center;
    border-radius: 12rpx;
    background: $primary;
    color: #fff;
    font-size: 30rpx;
  }

  .submit-btn.disabled {
    background: #b5dcd9;
  }

  /* 规格选择弹窗 */
  .modal-mask {
    position: fixed;
    left: 0;
    top: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.45);
    display: flex;
    align-items: flex-end;
    z-index: 1000;
  }

  .modal-panel {
    width: 100%;
    max-height: 70vh;
    background: #fff;
    border-radius: 24rpx 24rpx 0 0;
    padding: 30rpx;
    box-sizing: border-box;
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .modal-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
  }

  .modal-close {
    font-size: 44rpx;
    color: #999;
    line-height: 1;
  }

  .modal-goods {
    margin: 16rpx 0 10rpx;
    font-size: 26rpx;
    color: #666;
  }

  .sku-list {
    max-height: 50vh;
  }

  .sku-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 20rpx;
    margin-top: 16rpx;
    background: #f7f9fb;
    border: 1rpx solid #e2e8ef;
    border-radius: 12rpx;
    &:active { background: #eaf5f5; }
  }

  .sku-text {
    font-size: 28rpx;
    color: #333;
  }

  .sku-no {
    font-size: 22rpx;
    color: #999;
    margin-left: 20rpx;
    flex-shrink: 0;
  }
</style>
