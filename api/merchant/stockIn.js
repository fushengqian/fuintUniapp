import request from '@/utils/request'

const api = {
  goods: 'merchantApi/stockIn/goods',
  submit: 'merchantApi/stockIn/submit',
  list: 'merchantApi/stockIn/list',
  detail: 'merchantApi/stockIn/detail'
}

// 根据条码查询商品
export function findGoodsByCode(code) {
  return request.get(api.goods, { code: code })
}

// 提交入库申请
export function submitStockIn(param) {
  return request.post(api.submit, param)
}

// 入库单列表
export function stockInList(param) {
  return request.post(api.list, param)
}

// 入库单详情
export function stockInDetail(param) {
  return request.post(api.detail, param)
}
