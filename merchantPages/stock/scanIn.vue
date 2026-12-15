<template>
  <view class="page">
    <!-- 扫码入口 -->
    <view class="scan-block">
      <view class="scan-btn" @click="scanCode">
        <image class="scan-icon" src="/static/icon/saoma.png" mode="aspectFit"></image>
        <text>扫码添加商品</text>
      </view>
      <view class="scan-tip">扫描商品条码，重复扫码自动累加数量</view>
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
  </view>
</template>

<script>
  import { findGoodsByCode, submitStockIn } from '@/api/merchant/stockIn'

  export default {
    data() {
      return {
        imagePath: '',
        goodsList: [],
        remark: '',
        submitting: false
      }
    },

    methods: {
      // 扫码
      scanCode() {
        const app = this
        uni.scanCode({
          success(res) {
            const code = res.result
            findGoodsByCode(code).then(response => {
              const goods = response.data.goods
              app.imagePath = response.data.imagePath || ''
              const skuId = goods.skuId || 0
              // 同一商品+规格重复扫码则累加数量
              const exist = app.goodsList.find(item => item.goodsId === goods.goodsId && item.skuId === skuId)
              if (exist) {
                exist.num = Number(exist.num || 0) + 1
                uni.showToast({ title: '已累加数量', icon: 'none' })
                return
              }
              // 多规格商品且扫到的是商品码，弹出规格选择
              if (goods.isSingleSpec !== 'Y' && !skuId) {
                const skuList = goods.skuList || []
                if (skuList.length === 0) {
                  uni.showToast({ title: '该商品暂无规格', icon: 'none' })
                  return
                }
                uni.showActionSheet({
                  itemList: skuList.map(s => s.skuNo || ('规格' + s.id)),
                  success(actionRes) {
                    const sku = skuList[actionRes.tapIndex]
                    app.addItem(goods, sku.id, sku.skuNo, code)
                  }
                })
                return
              }
              app.addItem(goods, skuId, goods.skuNo || '', code)
            }).catch(err => {
              uni.showToast({ title: (err && err.message) || '未找到对应商品', icon: 'none' })
            })
          }
        })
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
  .page {
    min-height: 100vh;
    background: #f5f6f8;
    padding-bottom: 160rpx;
  }

  .scan-block {
    padding: 40rpx 30rpx 30rpx;
    background: #fff;
    text-align: center;
  }

  .scan-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 90rpx;
    border-radius: 12rpx;
    background: #00acac;
    color: #fff;
    font-size: 32rpx;

    .scan-icon {
      width: 44rpx;
      height: 44rpx;
      margin-right: 16rpx;
    }
  }

  .scan-tip {
    margin-top: 20rpx;
    font-size: 24rpx;
    color: #999;
  }

  .section {
    margin-top: 20rpx;
    padding: 24rpx 30rpx;
    background: #fff;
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
    bottom: 0;
    padding: 20rpx 30rpx;
    background: #fff;
    box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.05);
  }

  .submit-btn {
    height: 88rpx;
    line-height: 88rpx;
    text-align: center;
    border-radius: 12rpx;
    background: #00acac;
    color: #fff;
    font-size: 30rpx;
  }

  .submit-btn.disabled {
    background: #b5dcd9;
  }
</style>
