<template>
  <view class="container">
    <view class="search-wrapper">
      <view class="search-input">
        <view class="search-input-wrapper">
          <view class="right">
            <input v-model="code" class="input" placeholder="请输入订单核销码..." type="text"></input>
          </view>
          <view class="scan u-icon-wrap">
             <view class="icon" @click="doScan">
               <u-icon name="scan"></u-icon>
             </view>
          </view>
        </view>
      </view>
    </view>
    <view class="photo-wrapper">
      <view class="photo-title">核销拍照（选填）</view>
      <view class="image-list">
        <view class="image-preview" v-for="(image, imageIndex) in imageList" :key="imageIndex">
          <text class="image-delete" @click="deleteImage(imageIndex)">×</text>
          <image class="image" mode="aspectFill" :src="image.path" @click="previewImage(imageIndex)"></image>
        </view>
        <view v-if="imageList.length < maxImageLength" class="image-picker" @click="chooseImage()">
          <text class="choose-icon">+</text>
          <text class="choose-text">拍照/上传</text>
        </view>
      </view>
    </view>
    <view class="remark-wrapper">
      <view class="remark-title">核销备注（选填）</view>
      <textarea
        v-model="remark"
        class="remark-input"
        placeholder="请输入核销备注"
        maxlength="200"
      ></textarea>
    </view>
    <view class="main-form">
      <view class="footer">
        <view class="btn-wrapper">
          <view class="btn-item btn-item-main" :class="{ disabled }" @click="doSubmit()">确定核销</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
  import * as orderApi from '@/api/merchant/order.js'
  import * as UploadApi from '@/api/upload'

  const maxImageLength = 6

  export default {
    data() {
      return {
        code: '',
        orderId: '',
        // 核销备注
        remark: '',
        // 核销照片
        imageList: [],
        maxImageLength,
        // 按钮禁用
        disabled: false
      }
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {
       this.orderId = options.orderId ? options.orderId : '';
    },

    methods: {
      
      /**
       * 扫码
       */
      doScan() {
          const app = this;
          uni.scanCode({
              success: function(res) {
                const result = res.result;
                // 尝试解析JSON格式的二维码内容
                try {
                  const qrData = JSON.parse(result);
                  if (qrData.orderId && qrData.code) {
                    app.orderId = qrData.orderId;
                    app.code = qrData.code;
                  } else {
                    app.code = result;
                  }
                } catch (e) {
                  // 非JSON格式，直接作为核销码
                  app.code = result;
                }
              }
          });
      },
      
      /**
       * 选择图片
       */
      chooseImage() {
        const app = this;
        uni.chooseImage({
          count: app.maxImageLength - app.imageList.length,
          sizeType: ['original', 'compressed'],
          sourceType: ['album', 'camera'],
          success({ tempFiles }) {
            app.imageList = app.imageList.concat(tempFiles);
          }
        });
      },

      /**
       * 删除图片
       */
      deleteImage(index) {
        this.imageList.splice(index, 1);
      },

      /**
       * 预览图片
       */
      previewImage(index) {
        const urls = this.imageList.map(item => item.path);
        uni.previewImage({ current: index, urls });
      },

      /**
       * 提交核销
       */
      doSubmit() {
        const app = this;
        if (!app.code || !app.orderId) {
            return false;
        }
        app.disabled = true;
        // 照片非必传：有照片则先上传，再核销
        const submit = (verifyImage) => {
          orderApi.confirm({ 'orderId': app.orderId, 'code': app.code, 'remark': app.remark, 'verifyImage': verifyImage })
            .then(result => {
                  if (parseInt(result.code) === 200) {
                      app.code = '';
                      app.remark = '';
                      app.imageList = [];
                      app.disabled = false;
                      app.$success("核销成功！");
                  } else {
                      app.disabled = false;
                      app.$error(result.message ? result.message : "抱歉，核销失败！");
                  }
            })
            .catch(() => { app.disabled = false; });
        };
        if (app.imageList.length > 0) {
          UploadApi.image(app.imageList)
            .then(results => {
              // 上传接口返回对象数组（含 url/domain/fileName），与系统其他图片字段保持一致，存相对路径 fileName（多张逗号分隔）
              const fileNames = (results || []).map(item => {
                if (typeof item === 'string') {
                  return item;
                }
                return item && item.fileName;
              }).filter(Boolean);
              submit(fileNames.join(','));
            })
            .catch(() => { app.disabled = false; app.$error("照片上传失败，请重试"); });
        } else {
          submit('');
        }
      }
    }
  }
</script>

<style lang="scss" scoped>
  .container {
    padding: 20rpx;
    min-height: 100vh;
    background: #f7f7f7;
  }

  .search-wrapper {
    display: flex;
    height: 100rpx;
    margin-top: 80rpx;
    padding: 0 5rpx;
  }

  // 搜索输入框
  .search-input {
    width: 100%;
    background: #fff;
    border-radius: 10rpx 0 0 10rpx;
    box-sizing: border-box;
    overflow: hidden;
    .search-input-wrapper {
      display: flex;
      .right {
        flex: 1;
        input {
          font-size: 30rpx;
          height: 100rpx;
          line-height: 100rpx;
          padding-left: 30rpx;
          .input-placeholder {
            color: #aba9a9;
          }
        }
      }
      
      .scan {
        display: flex;
        width: 60rpx;
        justify-content: center;
        align-items: center;
        .icon {
          display: block;
          color: #b4b4b4;
          font-size: 48rpx;
        }
      
      }
    }
  }
  .remark-wrapper {
    margin-top: 20rpx;
    padding: 30rpx;
    background: #fff;
    border-radius: 10rpx;
    .remark-title {
      font-size: 28rpx;
      color: #333;
      margin-bottom: 20rpx;
    }
    .remark-input {
      width: 100%;
      min-height: 140rpx;
      padding: 20rpx;
      box-sizing: border-box;
      font-size: 28rpx;
      color: #333;
      background: #f8f8f8;
      border-radius: 8rpx;
    }
  }
  .photo-wrapper {
    margin-top: 40rpx;
    padding: 30rpx;
    background: #fff;
    border-radius: 10rpx;
    .photo-title {
      font-size: 28rpx;
      color: #333;
      margin-bottom: 20rpx;
    }
    .image-list {
      display: flex;
      flex-wrap: wrap;
      .image-preview, .image-picker {
        width: 160rpx;
        height: 160rpx;
        margin: 0 20rpx 20rpx 0;
        position: relative;
        border-radius: 8rpx;
        overflow: hidden;
      }
      .image-preview {
        .image {
          width: 100%;
          height: 100%;
        }
        .image-delete {
          position: absolute;
          top: 0;
          right: 0;
          width: 40rpx;
          height: 40rpx;
          line-height: 36rpx;
          text-align: center;
          font-size: 34rpx;
          color: #fff;
          background: rgba(0, 0, 0, 0.5);
          z-index: 2;
        }
      }
      .image-picker {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background: #f5f5f5;
        border: 2rpx dashed #ddd;
        .choose-icon {
          font-size: 60rpx;
          color: #bbb;
          line-height: 1;
        }
        .choose-text {
          font-size: 22rpx;
          color: #999;
          margin-top: 10rpx;
        }
      }
    }
  }

  /* 底部操作栏 */
  .footer {
    margin-top: 60rpx;
    .btn-wrapper {
      height: 100%;
      display: flex;
      align-items: center;
      padding: 0 5rpx;
    }
    .btn-item {
      flex: 1;
      font-size: 28rpx;
      height: 80rpx;
      line-height: 80rpx;
      text-align: center;
      color: #fff;
      border-radius: 40rpx;
    }
  
    .btn-item-main {
      background: linear-gradient(to right, #f9211c, #ff6335);
      // 禁用按钮
      &.disabled {
        background: #ff9779;
      }
    }
  }
</style>
