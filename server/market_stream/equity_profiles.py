"""Chinese issuer notes for the read-only Binance equity market.

Only FEATURED extends the ranked universe. Descriptions never authorize a feed
or an order. ETF multiples describe the underlying fund's daily target.
"""


def company(name, category, description):
    return {"kind": "company", "name": name, "category": category, "description": description}


def fund(name, description, multiple=1):
    category = "指数 ETF"
    if multiple != 1:
        category = f"{abs(multiple)} 倍{'反向' if multiple < 0 else '做多'} ETF"
        description = f"目标是获得{description}单日涨跌幅的{'反向' if multiple < 0 else ''}{abs(multiple)} 倍。每日重置，跨日回报可能偏离该倍数。"
    return {"kind": "etf", "name": name, "category": category, "description": description}


# Ordered by the requested themes. STXX tracks Seagate (STX). STXUSDT is crypto.
FEATURED = {
    "MUUSDT": company("美光科技", "存储芯片", "设计和制造 DRAM、NAND 闪存与高带宽内存 HBM，产品用于数据中心、个人电脑和移动设备。"),
    "WDCUSDT": company("西部数据", "数据存储", "研发和制造机械硬盘，为云服务商、企业及个人用户提供大容量数据存储。"),
    "STXXUSDT": company("希捷科技", "数据存储", "美股代码为 STX，主营大容量机械硬盘和存储系统，服务于云数据中心、企业和个人用户。"),
    "EWYUSDT": fund("iShares 韩国 ETF", "跟踪 MSCI 韩国 25/50 指数，覆盖韩国市场的大中型上市公司，包括半导体、金融与汽车企业。"),
    "KORUUSDT": fund("Direxion 韩国 ETF", "MSCI 韩国 25/50 指数", 3),

    "SOXLUSDT": fund("Direxion 半导体 ETF", "纽交所半导体指数", 3),
    "SOXXUSDT": fund("iShares 半导体 ETF", "跟踪纽交所半导体指数，覆盖在美国上市的芯片设计、制造和半导体设备企业。"),
    "AVGOUSDT": company("博通", "半导体与软件", "提供网络交换芯片、定制加速芯片和无线连接器件，也通过 VMware 等产品提供企业基础设施软件。"),
    "TSMUSDT": company("台积电", "晶圆代工", "为芯片设计公司代工生产集成电路，提供先进制程和封装技术，应用于高性能计算与智能手机等领域。"),
    "AMDUSDT": company("超威半导体", "芯片设计", "设计服务器和个人电脑处理器、图形芯片与 AI 加速器，主要产品包括 EPYC、锐龙和 Instinct。"),
    "INTCUSDT": company("英特尔", "半导体", "设计、制造个人电脑与服务器处理器，同时为其他芯片公司提供晶圆代工和先进封装服务。"),
    "ARMUSDT": company("安谋", "处理器架构", "向芯片厂商授权处理器架构和内核设计，通过授权费与按芯片出货量收取的版税获得收入。"),
    "TXNUSDT": company("德州仪器", "模拟芯片", "研发和制造模拟芯片与嵌入式处理器，用于电源管理、信号转换、工业控制和汽车电子。"),
    "TERUSDT": company("泰瑞达", "半导体测试", "提供芯片和电子系统的自动化测试设备，也生产用于工厂自动化的协作机器人和移动机器人。"),
    "STMUSDT": company("意法半导体", "功率半导体", "设计和生产微控制器、传感器与功率器件，应用于汽车、工业设备和消费电子。"),
    "NVDLUSDT": fund("GraniteShares 英伟达 ETF", "英伟达股票（NVDA）", 2),
    "DAMDUSDT": fund("Defiance 超威半导体 ETF", "超威半导体股票（AMD）", -2),

    "MRVLUSDT": company("迈威尔科技", "数据中心芯片", "开发定制计算芯片、高速网络和光互连芯片，帮助数据中心在服务器与交换机之间传输数据。"),
    "MVLLUSDT": fund("GraniteShares 迈威尔 ETF", "迈威尔科技股票（MRVL）", 2),
    "COHRUSDT": company("高意", "光通信", "制造光收发模块、激光器和光学材料。产品用于数据中心高速互连、通信网络和精密加工。"),
    "DELLUSDT": company("戴尔科技", "计算硬件", "提供服务器、存储与网络设备，也销售个人电脑。数据中心业务包括面向 AI 训练和推理的服务器。"),
    "SMCIUSDT": company("超微电脑", "服务器", "设计和组装服务器、存储设备与整机柜系统，为 AI 计算和高性能计算提供液冷等散热方案。"),
    "NBISUSDT": company("Nebius", "AI 云服务", "建设 GPU 数据中心，向开发者和企业提供模型训练、微调及推理所需的算力、存储与云平台。"),
    "CEGUSDT": company("星座能源", "电力供应", "在美国运营以核电为主的发电资产，并为企业、公共机构和居民提供电力与能源服务。"),
    "VSTUSDT": company("Vistra", "电力供应", "在美国经营发电与零售供电业务，发电资产涵盖天然气、核能和太阳能，并运营电池储能设施。"),

    "PLTRUSDT": company("帕兰蒂尔", "数据分析", "通过 Gotham、Foundry 和 AIP 等平台整合数据，让政府机构和企业在业务流程中使用分析模型与 AI。"),
    "ORCLUSDT": company("甲骨文", "云计算", "提供数据库、云基础设施和企业应用软件，支持企业管理财务、供应链和人力资源。"),
    "NETUSDT": company("Cloudflare", "网络安全", "运营全球边缘网络，为网站和应用提供内容分发、网络安全防护、零信任访问和边缘计算服务。"),
    "RDDTUSDT": company("Reddit", "社交平台", "运营按兴趣组织的在线讨论社区，用户发布内容并投票互动，收入来自广告、数据授权和订阅等业务。"),
    "MSTRUSDT": company("Strategy", "比特币储备", "原名 MicroStrategy，持有比特币作为主要储备资产，同时经营企业数据分析和商业智能软件业务。"),
    "COINUSDT": company("Coinbase", "数字资产服务", "运营数字资产交易平台，向个人和机构提供交易、托管及区块链基础设施服务。"),
    "HOODUSDT": company("Robinhood", "互联网券商", "通过线上平台为个人投资者提供股票、期权和数字资产交易，以及现金管理和订阅服务。"),
    "CRCLUSDT": company("Circle", "稳定币支付", "发行美元稳定币 USDC 和欧元稳定币 EURC，并为企业提供链上支付、结算及资金流转服务。"),

    "NVDAUSDT": company("英伟达", "AI 计算", "开发 GPU、网络设备与 CUDA 软件平台，用于数据中心的 AI 训练和推理、图形渲染与科学计算。"),
    "AAPLUSDT": company("苹果", "消费电子", "设计和销售 iPhone、Mac、iPad 及可穿戴设备，并提供应用分发、云存储和内容订阅服务。"),
    "MSFTUSDT": company("微软", "软件与云计算", "经营 Azure 云平台、Microsoft 365 办公软件、Windows 操作系统和 Xbox 游戏业务。"),
    "GOOGLUSDT": company("Alphabet", "互联网服务", "谷歌母公司，主要业务包括搜索广告、YouTube、Android 和谷歌云。GOOGL 对应其 A 类股。"),
    "AMZNUSDT": company("亚马逊", "电商与云计算", "经营线上零售、第三方卖家平台和物流网络，通过 AWS 提供云计算服务，也经营数字广告业务。"),
    "METAUSDT": company("Meta", "社交平台", "运营 Facebook、Instagram、WhatsApp 等社交应用，主要收入来自广告，并开发 AI 模型与智能眼镜。"),
    "TSLAUSDT": company("特斯拉", "新能源汽车", "设计、制造和销售电动汽车，提供充电和辅助驾驶服务，同时生产家用及电网级储能系统。"),
    "TSLLUSDT": fund("Direxion 特斯拉 ETF", "特斯拉股票（TSLA）", 2),
    "QQQUSDT": fund("Invesco 纳指 100 ETF", "跟踪纳斯达克 100 指数，覆盖在纳斯达克上市的大型非金融企业，涵盖科技、消费和医疗等行业。"),
    "TQQQUSDT": fund("ProShares 纳指 100 ETF", "纳斯达克 100 指数", 3),
    "SQQQUSDT": fund("ProShares 纳指 100 ETF", "纳斯达克 100 指数", -3),
    "SPYUSDT": fund("SPDR 标普 500 ETF", "跟踪标普 500 指数，覆盖美国多个行业的大型上市公司，成分股按自由流通市值加权。"),
}

# Additional notes are displayed only while the company is in the market-cap ranking.
PROFILES = {
    **FEATURED,
    "SPCXUSDT": company("SpaceX", "商业航天", "研发火箭和航天器，为客户提供卫星发射与载人航天服务，并通过星链卫星网络提供宽带连接。"),
    "ANTUSDT": company("Anthropic", "人工智能", "研发 Claude 系列大语言模型，为个人、开发者和企业提供对话助手、编程工具与模型调用服务。"),
    "LLYUSDT": company("礼来", "创新制药", "研发和销售处方药，覆盖糖尿病、肥胖症、肿瘤、免疫系统疾病及神经系统疾病等治疗领域。"),
    "BRKBUSDT": company("伯克希尔·哈撒韦", "多元控股", "旗下业务包括保险、铁路运输、能源和制造业，同时持有多家上市公司的股权。该合约对应 B 类股。"),
    "WMTUSDT": company("沃尔玛", "综合零售", "通过大型超市、山姆会员店及线上渠道销售食品、日用品和其他商品，并提供配送与自提服务。"),
    "SKHYUSDT": company("SK 海力士", "存储芯片", "韩国存储芯片厂商，主要产品包括 DRAM、NAND 闪存和高带宽内存 HBM，应用于服务器、AI 加速器与手机。"),
    "JPMUSDT": company("摩根大通", "银行", "向个人、企业及机构提供存贷款、信用卡、支付、投资银行和资产管理服务。"),
    "VUSDT": company("Visa", "支付网络", "运营全球电子支付网络，连接商户、收单机构和发卡银行，处理支付授权、清算与结算。"),
    "JNJUSDT": company("强生", "医疗健康", "经营创新药与医疗器械业务，产品覆盖肿瘤和免疫治疗、外科手术、心血管与眼科等领域。"),
    "XOMUSDT": company("埃克森美孚", "石油天然气", "从事石油和天然气勘探、开采、炼制与销售，并生产润滑油及石化材料。"),
    "ABBVUSDT": company("艾伯维", "生物制药", "研发和销售免疫、肿瘤、神经科学及眼科药物，同时经营医疗美容产品业务。"),
    "ASMLUSDT": company("阿斯麦", "光刻设备", "为晶圆厂提供极紫外和深紫外光刻系统，用于把芯片电路图案转移到硅片上。"),
    "CSCOUSDT": company("思科", "网络设备", "向企业、数据中心和电信运营商提供交换机、路由器、网络安全软件及协作服务。"),
    "COSTUSDT": company("开市客", "会员制零售", "经营会员制仓储卖场，销售食品、生鲜与日用品等商品，并向会员收取年费。"),
    "KOUSDT": company("可口可乐", "饮料", "经营碳酸饮料、果汁、饮用水等品牌，通过装瓶和分销合作伙伴将产品销往全球市场。"),
    "PANWUSDT": company("派拓网络", "网络安全", "为企业提供防火墙、云安全、威胁检测和响应平台，保护网络、云端应用与终端设备。"),
    "MRKUSDT": company("默沙东", "制药", "研发和销售处方药及疫苗，覆盖肿瘤、传染病等领域，同时提供动物保健产品。"),
    "HDUSDT": company("家得宝", "家居建材", "面向家庭用户和专业承包商销售建材、工具与家装用品，也提供安装和设备租赁服务。"),
}
