<template>
  <view class="page">
    <!-- 顶部 -->
    <view class="page-header">
      <view class="header-title">入库单</view>
      <view class="header-add" @click="onAdd">
        <text class="iconfont icon-add"></text>
        <text>扫码入库</text>
      </view>
    </view>

    <!-- 状态筛选 -->
    <view class="status-tabs">
      <view class="tab-item" :class="{ active: filterStatus === '' }" @click="onFilterChange('')">全部</view>
      <view class="tab-item" :class="{ active: filterStatus === 'U' }" @click="onFilterChange('U')">待审核</view>
      <view class="tab-item" :class="{ active: filterStatus === 'A' }" @click="onFilterChange('A')">已通过</view>
      <view class="tab-item" :class="{ active: filterStatus === 'N' }" @click="onFilterChange('N')">已拒绝</view>
    </view>

    <!-- 列表 -->
    <view v-if="list.length > 0" class="in-list">
      <view class="in-item" v-for="(item, index) in list" :key="index" @click="onDetail(item)">
        <view class="in-header">
          <view class="in-no">
            <text class="no-label">单号：</text>
            <text class="no-value">{{ item.inNo }}</text>
          </view>
          <view class="in-status" :class="'status-' + item.status">{{ statusText(item.status) }}</view>
        </view>
        <view class="in-body">
          <text class="info-item">提交人：{{ item.operator || '-' }}</text>
          <text class="info-item">提交时间：{{ formatTime(item.createTime) }}</text>
          <text v-if="item.description" class="info-item">备注：{{ item.description }}</text>
          <text v-if="item.auditRemark" class="info-item">审核备注：{{ item.auditRemark }}</text>
        </view>
      </view>
    </view>
    <view v-else class="empty">暂无入库单</view>

    <!-- 详情弹窗 -->
    <view v-if="detailVisible" class="mask" @click="detailVisible = false"></view>
    <view v-if="detailVisible" class="detail-popup">
      <view class="popup-title">
        <text>入库单详情</text>
        <text class="popup-close" @click="detailVisible = false">×</text>
      </view>
      <scroll-view scroll-y class="popup-content">
        <view class="detail-row"><text class="label">单号</text><text class="value">{{ detailInfo.inNo }}</text></view>
        <view class="detail-row"><text class="label">状态</text><text class="value">{{ statusText(detailInfo.status) }}</text></view>
        <view class="detail-row"><text class="label">提交人</text><text class="value">{{ detailInfo.operator || '-' }}</text></view>
        <view class="detail-row"><text class="label">备注</text><text class="value">{{ detailInfo.description || '-' }}</text></view>
        <view v-if="detailInfo.auditRemark" class="detail-row"><text class="label">审核备注</text><text class="value">{{ detailInfo.auditRemark }}</text></view>
        <view class="detail-section-title">商品清单</view>
        <view class="detail-goods" v-for="(item, index) in detailItems" :key="index">
          <view class="goods-name">{{ item.goodsName || ('商品' + item.goodsId) }}</view>
          <view class="goods-meta">
            <text>条码：{{ item.goodsNo || '-' }}</text>
            <text v-if="item.skuNo">规格：{{ item.skuNo }}</text>
            <text>数量：{{ item.num }}</text>
          </view>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script>
  import { stockInList, stockInDetail } from '@/api/merchant/stockIn'

  export default {
    data() {
      return {
        list: [],
        filterStatus: '',
        detailVisible: false,
        detailInfo: {},
        detailItems: []
      }
    },

    onShow() {
      this.loadList()
    },

    methods: {
      loadList() {
        stockInList({ page: 1, pageSize: 50, status: this.filterStatus }).then(response => {
          const p = response.data.paginationResponse || {}
          this.list = p.content || []
        }).catch(() => {
          this.list = []
        })
      },

      onFilterChange(status) {
        this.filterStatus = status
        this.loadList()
      },

      onAdd() {
        uni.navigateTo({ url: '/merchantPages/stock/scanIn' })
      },

      onDetail(item) {
        stockInDetail({ id: item.id }).then(response => {
          this.detailInfo = response.data.stock || {}
          this.detailItems = response.data.itemList || []
          this.detailVisible = true
        }).catch(() => {
          uni.showToast({ title: '加载详情失败', icon: 'none' })
        })
      },

      statusText(status) {
        const names = { U: '待审核', A: '已通过', N: '已拒绝' }
        return names[status] || '-'
      },

      formatTime(time) {
        if (!time) return '-'
        // 后端返回毫秒时间戳
        if (typeof time === 'number' || /^\d+$/.test(String(time))) {
          const d = new Date(Number(time))
          const pad = n => (n < 10 ? '0' + n : '' + n)
          return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
            ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
        }
        // 后端返回日期字符串
        return String(time).replace('T', ' ').substring(0, 16)
      }
    }
  }
</script>

<style lang="scss" scoped>
  .page {
    min-height: 100vh;
    background: #f5f6f8;
  }

  .page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 26rpx 30rpx;
    background: #fff;
  }

  .header-title {
    font-size: 34rpx;
    font-weight: bold;
    color: #333;
  }

  .header-add {
    display: flex;
    align-items: center;
    color: #00acac;
    font-size: 26rpx;
  }

  .status-tabs {
    display: flex;
    background: #fff;
    padding: 0 20rpx;
    border-top: 1rpx solid #f0f0f0;
  }

  .tab-item {
    flex: 1;
    text-align: center;
    padding: 24rpx 0;
    font-size: 26rpx;
    color: #666;
    border-bottom: 4rpx solid transparent;
  }

  .tab-item.active {
    color: #00acac;
    border-bottom-color: #00acac;
  }

  .in-list {
    padding: 20rpx;
  }

  .in-item {
    margin-bottom: 20rpx;
    padding: 24rpx;
    background: #fff;
    border-radius: 12rpx;
    box-shadow: 0 1rpx 5rpx rgba(0, 0, 0, 0.05);
  }

  .in-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .no-label {
    font-size: 24rpx;
    color: #999;
  }

  .no-value {
    font-size: 26rpx;
    color: #333;
  }

  .in-status {
    font-size: 24rpx;
    padding: 6rpx 16rpx;
    border-radius: 20rpx;
  }

  .status-U { color: #e6a23c; background: #fdf6ec; }
  .status-A { color: #67c23a; background: #f0f9eb; }
  .status-N { color: #f56c6c; background: #fef0f0; }

  .in-body {
    margin-top: 16rpx;
    display: flex;
    flex-direction: column;
  }

  .info-item {
    font-size: 24rpx;
    color: #999;
    margin-top: 8rpx;
  }

  .empty {
    padding: 120rpx 0;
    text-align: center;
    color: #bbb;
    font-size: 28rpx;
  }

  .mask {
    position: fixed;
    left: 0; top: 0; right: 0; bottom: 0;
    background: rgba(0, 0, 0, 0.45);
    z-index: 100;
  }

  .detail-popup {
    position: fixed;
    left: 0; right: 0; bottom: 0;
    max-height: 75vh;
    background: #fff;
    border-radius: 24rpx 24rpx 0 0;
    z-index: 101;
    display: flex;
    flex-direction: column;
  }

  .popup-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 30rpx;
    font-size: 30rpx;
    font-weight: bold;
    border-bottom: 1rpx solid #f0f0f0;
  }

  .popup-close {
    font-size: 40rpx;
    color: #999;
    line-height: 1;
  }

  .popup-content {
    padding: 20rpx 30rpx 40rpx;
    max-height: 60vh;
  }

  .detail-row {
    display: flex;
    padding: 14rpx 0;
    font-size: 26rpx;
  }

  .detail-row .label {
    width: 160rpx;
    color: #999;
  }

  .detail-row .value {
    flex: 1;
    color: #333;
  }

  .detail-section-title {
    margin: 24rpx 0 12rpx;
    font-size: 28rpx;
    font-weight: bold;
    color: #333;
  }

  .detail-goods {
    padding: 16rpx 0;
    border-bottom: 1rpx solid #f0f0f0;
  }

  .goods-name {
    font-size: 26rpx;
    color: #333;
  }

  .goods-meta {
    margin-top: 8rpx;
    display: flex;
    flex-wrap: wrap;
    font-size: 22rpx;
    color: #999;

    text { margin-right: 20rpx; }
  }
</style>
